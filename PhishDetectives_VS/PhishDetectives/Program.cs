// Serves the Phish Detectives website (the files in the wwwroot folder).
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();   // opens index.html automatically
app.UseStaticFiles();    // serves style.css, data.js, app.js

app.Run();
