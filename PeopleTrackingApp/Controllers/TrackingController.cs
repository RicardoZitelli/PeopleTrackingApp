using Microsoft.AspNetCore.Mvc;
using PeopleTrackingApp.Models;
using System.Diagnostics;

namespace PeopleTrackingApp.Controllers
{
    public class TrackingController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }

        [HttpPost]
        public IActionResult SalvarDados([FromBody] TrackingData dados)
        {
            Debug.WriteLine($"[{DateTime.Now}] {dados.Name} - X:{dados.PosX} Y:{dados.PosY} Confiança:{dados.Confianca}");
            return Ok(new { sucesso = true });
        }
    }
}
