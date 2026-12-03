# New Year, New Us — pack review

Draft for owner approval before release. Price ₱99 (same as the other packs), sold for Couple, Friends and Circle rooms. 4 rounds of 6 questions in a pack game. Pack questions stay in English like the other packs; the pack name, tagline and perks are translated.

To change a question: edit `content/questions/new-year.json`, then run `npm run db:seed-sql`. Never delete a released question (remove it from content and it is deactivated).

**Release steps:** merge → apply `supabase/seed-questions.sql` to production (adds the pack + questions) → check the pack shows in a lobby.

## Mind Reader — couples & friends (16)

1. What's *Ana*'s real New Year's resolution? — Save more money / Get fit / Travel more / Glow up
2. How long will *Ana*'s resolution actually last? — One week / Until payday / Until February / All year, for real
3. Where does *Ana* want to spend next New Year's Eve? — At home with family / On a beach / Abroad / At a big party
4. *Ana*'s usual job on New Year's Eve? — Cooking / Fireworks and noise / Taking photos / Asleep before midnight
5. What would *Ana* pick to get fit this year? — Pickleball / Gym / Running / Dance class
6. *Ana*'s biggest money goal this year? — An emergency fund / Save for a trip / Pay off debt / Buy something big
7. At the stroke of midnight, *Ana* is… — Jumping to grow taller / Making the most noise / Counting coins for luck / Hugging everyone
8. Which New Year's luck charm does *Ana* trust most? — Polka dots / 12 round fruits / Coins in pockets / None, just vibes
9. What will *Ana* try to cut back on first? — Milk tea / Online shopping / Staying up late / Nothing, no regrets
10. *Ana*'s dream trip this year? — Japan / Korea / Palawan or Siargao / Europe
11. If *Ana* picks up a new hobby this year, it's… — Pickleball / Baking / A new language / Painting
12. What does *Ana* most want to learn this year? — Cooking / Driving / Investing / An instrument
13. *Ana*'s January 1st usually looks like… — Sleeping till noon / Eating leftovers / Cleaning up / Already at the gym
14. How does *Ana* recover from all the holiday food? — A strict diet / Extra workouts / More leftovers / Pretends it didn't happen
15. *Ana*'s word for this year? — Peace / Money / Love / Adventure
16. This year, *Ana* wants more… — Sleep / Money / Travel / Time with friends

## This or That — every mode (26)

1. 5am pickleball or 5pm happy hour? — 5am pickleball / 5pm happy hour
2. New Year's Eve at home or out with friends? — At home / Out with friends
3. Fireworks or a good view of everyone else's? — Our own fireworks / Watch the neighbors'
4. Gym membership or free workouts on YouTube? — Gym membership / YouTube workouts
5. Pickleball or badminton? — Pickleball / Badminton
6. Run a 5K or bike 20K? — Run a 5K / Bike 20K
7. Save money or spend on experiences? — Save it / Spend on experiences
8. Big resolutions or small daily habits? — Big resolutions / Small daily habits
9. Plan the whole year or wing it? — Plan the whole year / Wing it
10. Countdown with family or with barkada? — Family / Barkada
11. Media noche ham or fruit salad? — Ham / Fruit salad
12. Leftover lechon or leftover spaghetti? — Lechon / Spaghetti
13. Diet starts January 1 or January 2? — January 1 / January 2, obviously
14. New year haircut or new year wardrobe? — New haircut / New wardrobe
15. Journal every day or a vision board? — Daily journal / Vision board
16. Beach trip or mountain trip this year? — Beach / Mountains
17. Local trips all year or one big trip abroad? — Local trips / One big trip abroad
18. Wake up early or stay up late this year? — Early bird / Night owl
19. Learn to cook or learn to invest? — Cook / Invest
20. Less screen time or more sleep? — Less screen time / More sleep
21. Workout partner or solo workouts? — Workout partner / Solo
22. Watch the sports or play the sports? — Watch / Play
23. Fun run medal or pickleball tournament trophy? — Fun run medal / Pickleball trophy
24. Keep the tree up or take it down on January 1? — Keep it up / Down on January 1
25. Polka dots or all white on New Year's Eve? — Polka dots / All white
26. Make a resolution or skip resolutions? — Make one / Skip them

## Who's More Likely — every mode (badge in brackets) (38)

1. Who's most likely to quit their resolution by January 15? [Resolution Dropout 📉]
2. Who's most likely to buy all the gym gear and go twice? [All Gear, No Gym 🏋️]
3. Who's most likely to get hooked on pickleball? [Pickleball Addict 🏓]
4. Who's most likely to actually keep their resolution all year? [Resolution Legend 🏆]
5. Who's most likely to be asleep before the countdown? [Countdown Snoozer 😴]
6. Who's most likely to make the most noise at midnight? [Human Torotot 📯]
7. Who's most likely to jump the highest at midnight to grow taller? [Height Hopeful 🦘]
8. Who's most likely to eat all the leftovers by January 2? [Leftover Hero 🍗]
9. Who's most likely to start a diet and break it the same day? [Diet Speedrun 🍰]
10. Who's most likely to sign up for a marathon on impulse? [Marathon on a Whim 🏃]
11. Who's most likely to blame the paddle after losing? [Paddle Blamer 🏓]
12. Who's most likely to travel the most this year? [Frequent Flyer ✈️]
13. Who's most likely to save the most money this year? [Savings Champ 💰]
14. Who's most likely to spend their 13th month pay by January 5? [Pay Day Vanisher 💸]
15. Who's most likely to make a vision board and never look at it again? [Vision Board Ghost 🖼️]
16. Who's most likely to wear polka dots head to toe for luck? [Lucky Polka Dot 🔴]
17. Who's most likely to still be saying "Happy New Year" in March? [Still Celebrating 🎉]
18. Who's most likely to take the first group photo of the year? [Official Photographer 📸]
19. Who's most likely to start a new business this year? [Future Boss 💼]
20. Who's most likely to move to a new city this year? [Fresh Start 🧳]
21. Who's most likely to learn a new skill and actually stick with it? [Skill Unlocked 🎓]
22. Who's most likely to wake up at 5am to work out? [Early Riser 🌅]
23. Who's most likely to cry during the countdown? [Sentimental Soul 😢]
24. Who's most likely to forget it's a new year when writing the date? [Still in Last Year 📅]
25. Who's most likely to be the loudest fan at a game? [Loudest Fan 📣]
26. Who's most likely to organize the next barkada trip? [Trip Planner 🗺️]
27. Who's most likely to go viral this year? [Main Character 🌟]
28. Who's most likely to finally clean out their closet? [Closet Cleaner 🧹]
29. Who's most likely to have the best glow up this year? [Glow Up of the Year ✨]
30. Who's most likely to win a sports tournament this year? [Champion 🥇]
31. Who's most likely to get a new pet this year? [New Pet Parent 🐶]
32. Who's most likely to read the most books this year? [Bookworm 📚]
33. Who's most likely to cook media noche next year? [Media Noche Chef 👩‍🍳]
34. Who's most likely to forget their own resolution? [What Resolution? 🤔]
35. Who's most likely to be the one we toast next New Year? [Toast of the Year 🥂]
36. Who's most likely to stay up the latest on New Year's Eve? [Last One Standing 🌙]
37. Who's most likely to say "new year, new me" and mean it? [New Year, New Me 🆕]
38. Who's most likely to run the group chat's fitness challenge? [Challenge Captain 💪]
