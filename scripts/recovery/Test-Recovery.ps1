#requires -Version 7.4
# Exercise only local functions and synthetic data. Never load a production key.
$ErrorActionPreference='Stop'
$tree=[Management.Automation.Language.Parser]::ParseFile("$PSScriptRoot\Backup.ps1",[ref]$null,[ref]$null)
foreach($fn in $tree.FindAll({param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst]},$false)){
 if($fn.Name -in 'Get-CalendarWeek','Get-ExpiredSets','Protect-PortableKey'){. ([scriptblock]::Create($fn.Extent.Text))}
}
$now=[datetime]::UtcNow
$sets=0..59|ForEach-Object {[pscustomobject]@{Name=$now.AddDays(-$_).ToString('yyyyMMddTHHmmssZ')}}
$expired=@(Get-ExpiredSets $sets)
if($expired.Count -lt 49 -or $expired.Count -gt 51){throw 'Retention size'}
if($sets[0..6]|Where-Object {$_ -in $expired}){throw 'Daily protection'}
foreach($week in 1..4){
 $wk=Get-CalendarWeek $now.AddDays(-7*$week)
 $first=$sets|Where-Object {(Get-CalendarWeek ([datetime]::ParseExact($_.Name,'yyyyMMddTHHmmssZ',[cultureinfo]::InvariantCulture,[Globalization.DateTimeStyles]::AssumeUniversal))) -eq $wk}|Select-Object -First 1
 if($first -in $expired){throw 'Weekly protection'}
}
if(Get-ExpiredSets $sets[0..3]){throw 'Early retention'}
'Retention simulation passed'
$pw=[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
function Read-Host {param($Prompt,[switch]$AsSecureString) ConvertTo-SecureString $pw -AsPlainText -Force}
$tmp=[IO.Path]::GetTempFileName()
try{
 $key=[Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
 $original=$key.Clone()
 Protect-PortableKey $tmp $false
 [Array]::Clear($key)
 Protect-PortableKey $tmp $true
 if(![Security.Cryptography.CryptographicOperations]::FixedTimeEquals($original,$key)){throw 'Wrong key'}
 $data=[IO.File]::ReadAllBytes($tmp)
 $data[64]=$data[64] -bxor 1
 [IO.File]::WriteAllBytes($tmp,$data)
 $rejected=$false
 try{Protect-PortableKey $tmp $true}catch{$rejected=$true}
 if(!$rejected){throw 'Modified key accepted'}
 'Portable key round trip and tamper rejection passed'
}finally{Remove-Item -LiteralPath $tmp}
