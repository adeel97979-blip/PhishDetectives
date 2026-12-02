PHISH DETECTIVES: THE TUESDAY MORNING HACK  (Microsoft Visual Studio project)
A website built with ASP.NET Core (.NET 8). Visual Studio runs it on your own computer.

HOW TO RUN
1. Unzip PhishDetectives_VS.zip.
2. Double-click PhishDetectives.sln. It opens in Visual Studio.
3. Press the green play button (or F5). The top bar should say "PhishDetectives".
   Your browser opens the website at http://localhost:5080.
4. To stop, close the browser tab and press the red square in Visual Studio (Shift+F5).

IF IT SAYS THE .NET VERSION IS WRONG
Open PhishDetectives\PhishDetectives.csproj and change net8.0 to your version (net9.0 or net10.0).

WHERE THE GAME FILES ARE  (PhishDetectives\wwwroot)
  index.html   the page
  style.css    colours and layout
  data.js      the story, evidence, questions, answers and settings
  app.js       the game logic
Edit a file, save it, then refresh the browser. No rebuild needed.

QUESTION TYPES (set in data.js)
  radio  one correct answer          check  choose the right ones
  sort   drag cards into boxes       match  drag an answer onto each item
  order  put steps in the right order (drag, or use the arrow buttons)
On phones and tablets, tap a card and then tap where it goes.

SETTINGS (bottom of data.js)
  certificateMin: 80   score needed to earn the printable certificate
  bonusSeconds / bonusPoints / hintCost / maxHints
