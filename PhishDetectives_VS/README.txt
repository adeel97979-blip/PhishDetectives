PHISH DETECTIVES: THE TUESDAY MORNING HACK  (Microsoft Visual Studio project)

HOW TO RUN
1. Unzip PhishDetectives_VS.zip.
2. Double-click PhishDetectives.sln. It opens in Visual Studio.
3. Press the green play button (or F5). The top bar should say "PhishDetectives".
   Your browser opens the game at http://localhost:5080.

IF IT SAYS THE .NET VERSION IS WRONG
Open PhishDetectives\PhishDetectives.csproj and change net8.0 to your version (net9.0 or net10.0).

NO VISUAL STUDIO? SIMPLEST OPTION
Open PhishDetectives\wwwroot and double-click index.html. It runs in any browser.

WHERE THE GAME FILES ARE
PhishDetectives\wwwroot\index.html, style.css, data.js (questions and answers), app.js (game logic).
