// Serves the Phish Detectives website (the files in the wwwroot folder).
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();   // opens index.html automatically
app.UseStaticFiles(new StaticFileOptions
{
    // serves style.css, data.js, app.js. "no-cache" makes the browser fetch fresh copies,
    // so any change you make to the game files shows up when you refresh the page.
    OnPrepareResponse = ctx => ctx.Context.Response.Headers["Cache-Control"] = "no-cache"
});

app.Run();
