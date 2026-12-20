#requires -Version 7.4
[CmdletBinding()]
param(
 [ValidateSet('Backup','Verify','Status','Install','Export','VerifyExport')][string]$Mode='Backup',
 [string]$Folder,
 [string]$Node='C:\Program Files\nodejs\node.exe'
)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
if (!(Test-Path -LiteralPath "$root\project") -or !(Test-Path -LiteralPath "$root\snapshots" -PathType Container)){throw 'Use the private installation'}
$log="$root\status.log"
function Write-RecoveryLog([string]$Text){
 Add-Content -LiteralPath $log -Value "$([datetime]::UtcNow.ToString('o')) $Text"
}
function Get-CalendarWeek([datetime]$When){
 $t=$When.ToUniversalTime()
 return "$([Globalization.ISOWeek]::GetYear($t))-$([Globalization.ISOWeek]::GetWeekOfYear($t))"
}
function Get-ExpiredSets($Sets){
 $days=@{}; $weeks=@{}
 $now=[datetime]::UtcNow
 foreach($set in ($Sets|Sort-Object Name -Descending)){
  $time=[datetime]::ParseExact($set.Name,'yyyyMMddTHHmmssZ',[cultureinfo]::InvariantCulture,[Globalization.DateTimeStyles]::AssumeUniversal).ToUniversalTime()
  $day=$time.Date
  $week=Get-CalendarWeek $time
  $keep=$false
  if(!$days.ContainsKey($day) -and $days.Count -lt 7){$days[$day]=1;$keep=$true}
  if($week -ne (Get-CalendarWeek $now) -and !$weeks.ContainsKey($week) -and $weeks.Count -lt 4){$weeks[$week]=1;$keep=$true}
  if(!$keep -and $time -lt $now.AddDays(-7)){ $set }
 }
}
function Invoke-Engine($Operation,$Path){
 $result=[Convert]::ToBase64String($key) | & $Node "$root\backup.mjs" $Operation $Path
 if($LASTEXITCODE -ne 0){throw 'Recovery engine failed'}
 $proof=$result|ConvertFrom-Json
 if(!$proof.allCountsMatched){throw 'Verification incomplete'}
 return $proof
}
function Protect-PortableKey($Path,[bool]$Open){
 $pass=Read-Host 'Offline passphrase (at least 20 characters, keep separately)' -AsSecureString
 if($pass.Length -lt 20){throw 'Passphrase too short'}
 $bytes=[Text.Encoding]::UTF8.GetBytes([Net.NetworkCredential]::new('',$pass).Password)
 try{
  if($Open){
   $blob=[IO.File]::ReadAllBytes($Path)
   if($blob.Length -ne 76){throw 'Invalid key envelope'}
   [byte[]]$salt=$blob[0..15];[byte[]]$nonce=$blob[16..27];[byte[]]$tag=$blob[28..43];[byte[]]$cipher=$blob[44..75]
  }else{
   $salt=[Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
   $nonce=[Security.Cryptography.RandomNumberGenerator]::GetBytes(12)
   $tag=[byte[]]::new(16);$cipher=[byte[]]::new(32)
  }
  $derived=[Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2($bytes,$salt,600000,'SHA256',32)
  $aes=[Security.Cryptography.AesGcm]::new($derived,16)
  if($Open){$aes.Decrypt($nonce,$cipher,$tag,$key)}else{
   $aes.Encrypt($nonce,$key,$cipher,$tag)
   [IO.File]::WriteAllBytes($Path,[byte[]]($salt+$nonce+$tag+$cipher))
  }
 }finally{
  [Array]::Clear($bytes)
  if($derived){[Array]::Clear($derived)}
  if($aes){$aes.Dispose()}
  $pass.Dispose()
 }
}
Push-Location -LiteralPath $root
$stage='start'
try{
 $lock=[IO.File]::Open("$root\run.lock",'OpenOrCreate','ReadWrite','None')
 if($Mode -eq 'Install'){
  $action=New-ScheduledTaskAction -Execute "$PSHOME\pwsh.exe" -Argument ('-NoProfile -NonInteractive -File "' + $PSCommandPath + '" -Mode Backup') -WorkingDirectory $root
  $principal=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
  $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 25) -RestartCount 2 -RestartInterval (New-TimeSpan -Minutes 15)
  Register-ScheduledTask -TaskName 'USVSUS Daily Recovery' -Action $action -Trigger (New-ScheduledTaskTrigger -Daily -At '03:35') -Principal $principal -Settings $settings
  return
 }
 $sets=@(Get-ChildItem -LiteralPath "$root\snapshots" -Directory|Where-Object {$_.Name -match '^\d{8}T\d{6}Z$' -and !$_.LinkType -and (Test-Path -LiteralPath "$($_.FullName)\manifest.json")}|Sort-Object Name -Descending)
 if($Mode -eq 'Status'){
  Get-Content -LiteralPath $log -Tail 5
  if(!$sets.Count -or $sets[0].CreationTimeUtc -lt [datetime]::UtcNow.AddHours(-26)){throw 'Stale backup'}
  return
 }
 $stage='key'
 if($Mode -eq 'VerifyExport'){
  $key=[byte[]]::new(32)
  Protect-PortableKey "$Folder\recovery.key" $true
 }else{
  $key=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes("$root\key.dpapi"),$null,'CurrentUser')
 }
 if($Mode -eq 'Backup'){
  $stage='capture-restore'
  $id=[datetime]::UtcNow.ToString('yyyyMMddTHHmmssZ')
  $pending="$root\snapshots\.pending-$id"
  $proof=Invoke-Engine Backup $pending
  Rename-Item -LiteralPath $pending -NewName $id
  $stage='retention'
  $all=@(Get-Item -LiteralPath "$root\snapshots\$id")+$sets
  foreach($old in (Get-ExpiredSets $all)){
   if($old.Parent.FullName -ne "$root\snapshots" -or $old.LinkType){throw 'Unexpected path'}
   $files=@(Get-ChildItem -LiteralPath $old.FullName -Force)
   if($files.Count -ne 2 -or ($files|Where-Object {$_.LinkType -or $_.PSIsContainer -or $_.Name -notin 'manifest.json','snapshot.enc'})){continue}
   $null=Invoke-Engine Verify $old.FullName
   foreach($file in $files){Remove-Item -LiteralPath $file.FullName}
   [IO.Directory]::Delete($old.FullName,$false)
  }
 }elseif($Mode -eq 'Export'){
  $stage='export'
  if(!$sets.Count -or ![IO.Path]::IsPathFullyQualified($Folder)){throw 'Need an absolute destination'}
  $dest=Join-Path $Folder $sets[0].Name
  if(Test-Path -LiteralPath $dest){throw 'Refusing to replace a copy'}
  New-Item -ItemType Directory -Path $dest|Out-Null
  Protect-PortableKey "$dest\recovery.key" $false
  foreach($n in 'snapshot.enc','manifest.json'){Copy-Item -LiteralPath (Join-Path $sets[0].FullName $n) -Destination $dest}
  $proof=Invoke-Engine Verify $dest
  Write-Output 'Run VerifyExport with the new folder and re-enter the passphrase before relying on this copy.'
 }else{
  $stage='verify'
  if(!$Folder){$Folder=$sets[0].FullName}
  $proof=Invoke-Engine Verify $Folder
 }
 Write-RecoveryLog "OK $Mode restoreMs=$($proof.restoreMs)"
 $proof
}catch{
 Write-RecoveryLog "FAILED $Mode $stage"
 throw "Recovery failed at $stage. Review task status and private installation."
}finally{
 if($lock){$lock.Dispose()}
 if($key){[Array]::Clear($key)}
 Pop-Location
}
