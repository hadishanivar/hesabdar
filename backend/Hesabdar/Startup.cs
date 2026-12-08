using Hesabdar.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerUI;
using Microsoft.Extensions.FileProviders;
using System;
using System.IO;
using System.Linq;
using System.Text;
namespace Hesabdar
{
    public class Startup
    {
        public Startup(IConfiguration configuration) => this.configuration = configuration;

        private readonly IConfiguration configuration;

        public IConfiguration GetConfiguration() => configuration;

        // This method gets called by the runtime. Use this method to add services to the container.
        public void ConfigureServices(IServiceCollection services)
        {

            services.AddCors(options => options.AddPolicy("Cors", builder =>
            {
                builder
                .AllowAnyOrigin()
                .AllowAnyMethod()
                .AllowAnyHeader();
            }));

            services.AddMvc(options => options.EnableEndpointRouting = false).AddNewtonsoftJson();

            services.AddSwaggerGen(c =>
            {
                c.SwaggerDoc("v1", new OpenApiInfo
                {
                    Version = "v1",
                    Title = "Hesabdar rest api",
                    Description = "Small accounting system",
                });

                c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Description = "JWT Authorization header using the Bearer scheme. Example: \"Authorization: Bearer {token}\"",
                    Name = "Authorization",
                    In = ParameterLocation.Header,
                    Type = SecuritySchemeType.ApiKey
                });

                // Set the comments path for the Swagger JSON and UI.
                var basePath = AppContext.BaseDirectory;
                var xmlPath = Path.Combine(basePath, "Hesabdar.xml");
            });

            var hessabdarConnectionString = "DataSource=" + $"{Path.Combine(AppContext.BaseDirectory, "Hesabdar.db")}";
            var userDbConnectionString = "DataSource=" + $"{Path.Combine(AppContext.BaseDirectory, "User.db")}";

            services.AddDbContext<HesabdarContext>(options =>
                options.UseSqlite(hessabdarConnectionString));

            services.AddDbContext<UserDbContext>(options =>
                options.UseSqlite(userDbConnectionString));



            services.AddIdentity<IdentityUser, IdentityRole>().AddEntityFrameworkStores<UserDbContext>();

            var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("HesabdarSigningKeyxy"));

            services.AddAuthentication(options =>
           {
               options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
               options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
           })
           .AddJwtBearer(cfg =>
           {
               cfg.RequireHttpsMetadata = false;
               cfg.SaveToken = true;
               cfg.TokenValidationParameters = new TokenValidationParameters()
               {
                   IssuerSigningKey = signingKey,
                   ValidateAudience = false,
                   ValidateIssuer = false,
                   ValidateLifetime = false,
                   ValidateIssuerSigningKey = true
               };
           });

            services.Configure<IdentityOptions>(options =>
            {
                // Password settings
                options.Password.RequireDigit = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = false;
                options.Password.RequiredUniqueChars = 6;

                // Lockout settings
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(30);
                options.Lockout.MaxFailedAccessAttempts = 10;
                options.Lockout.AllowedForNewUsers = true;

                // User settings
                options.User.RequireUniqueEmail = false;

            });

        }

        // This method gets called by the runtime. Use this method to configure the HTTP request pipeline.
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            InitializeDatabases(app);

            if (env.IsDevelopment())
            {
                app.UseDeveloperExceptionPage();

                app.UseSwagger();

                app.UseSwaggerUI(c =>
                {
                    c.SwaggerEndpoint("/swagger/v1/swagger.json", "My API V1");
                    c.DocExpansion(DocExpansion.None);
                });
            }

            // Serve the built frontend (frontend/dist) when it exists, so the
            // whole app is available from one address on a server.
            var distPath = FindFrontendDist(env);
            if (distPath != null)
            {
                var fileProvider = new PhysicalFileProvider(distPath);

                // SPA fallback: GETs without a file extension (outside /api and
                // /swagger) get index.html so client routes can be opened directly.
                app.Use(async (context, next) =>
                {
                    var requestPath = context.Request.Path;
                    if (context.Request.Method == "GET"
                        && !requestPath.StartsWithSegments("/api")
                        && !requestPath.StartsWithSegments("/swagger")
                        && !Path.HasExtension(requestPath.Value ?? string.Empty))
                    {
                        context.Request.Path = "/index.html";
                    }
                    await next();
                });

                app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = fileProvider });
                app.UseStaticFiles(new StaticFileOptions { FileProvider = fileProvider });
            }

            app.UseCors("Cors");
            app.UseMvc();
        }

        private static string FindFrontendDist(IWebHostEnvironment env)
        {
            var candidates = new[]
            {
                // dotnet run from backend/Hesabdar
                Path.Combine(env.ContentRootPath, "..", "..", "frontend", "dist"),
                // publish layout with the repo next to it
                Path.Combine(env.ContentRootPath, "frontend", "dist"),
                // frontend/dist copied next to the published binary
                Path.Combine(AppContext.BaseDirectory, "frontend", "dist"),
                Path.Combine(AppContext.BaseDirectory, "wwwroot"),
            };

            return candidates
                .Select(Path.GetFullPath)
                .FirstOrDefault(Directory.Exists);
        }

        private static void InitializeDatabases(IApplicationBuilder app)
        {
            try
            {
                using var scope = app.ApplicationServices.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<HesabdarContext>();
                EnsureSchema(db, "Deal");
                EnsureSchema(scope.ServiceProvider.GetRequiredService<UserDbContext>(), "AspNetUsers");
                SeedSelfDealer(db);
                Console.WriteLine("hesabdar: database initialization finished");
            }
            catch (Exception ex)
            {
                // never take the server down because of database initialization;
                // surface the problem in the log and keep serving
                Console.WriteLine("hesabdar: database initialization failed: " + ex);
            }
        }

        // Dealer id 1 is the shop's own account ("me"): payments reference it and
        // the statistics endpoints default to it. Seed it on fresh installs.
        private static void SeedSelfDealer(HesabdarContext db)
        {
            if (!db.Dealer.Any(u => u.Id == 1))
            {
                db.Dealer.Add(new Dealer { Id = 1, Name = "خودم" });
                db.SaveChanges();
                Console.WriteLine("hesabdar: self dealer (id 1) created");
            }
        }

        private static void EnsureSchema(DbContext context, string probeTable)
        {
            try
            {
                context.Database.ExecuteSqlRaw($"SELECT 1 FROM \"{probeTable}\" LIMIT 1");
            }
            catch
            {
                // fresh install (or an empty leftover database file): create the schema
                try { context.Database.EnsureDeleted(); } catch { }
                context.Database.EnsureCreated();
                Console.WriteLine("hesabdar: schema created for " + probeTable);
            }
        }
    }
}
