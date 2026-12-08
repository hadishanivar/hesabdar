using Hesabdar.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Dynamic.Core;
using System.Threading.Tasks;

namespace Hesabdar.Controllers
{

    public partial class DealerController : Controller
    {
        // GET: api/Dealer
        [HttpGet]
        public IActionResult Dealers([FromQuery] int page = 1, [FromQuery] int perPage = 10, [FromQuery] string sort = "id desc", [FromQuery] string filter = "")
        {

            var dealers = _context.Dealer.Where(d => d.Id != 1).ToList();
            ApplyBalances(dealers);

            var paged = dealers.AsQueryable().OrderBy(sort).PageResult(page, perPage);
            return Ok(paged);
        }

        // SQLite cannot SUM decimal columns in SQL; aggregate in memory instead.
        // Balance = (paid, dealer->me) - (paid, me->dealer), exactly like the SQL form.
        private void ApplyBalances(List<Dealer> dealers)
        {
            var payments = _context.Payment
                .Where(u => u.Paid && (u.PayeeId == 1 || u.PayerId == 1))
                .Select(u => new { u.PayerId, u.PayeeId, u.Amount })
                .ToList();

            foreach (var d in dealers)
            {
                var received = payments.Where(u => u.PayeeId == 1 && u.PayerId == d.Id).Sum(u => u.Amount);
                var paid = payments.Where(u => u.PayerId == 1 && u.PayeeId == d.Id).Sum(u => u.Amount);
                d.Balance = received - paid;
            }
        }
        [HttpGet("Suggest")]
        [HttpGet("Suggest/{text}")]
        public IActionResult GetSuggestedDealers([FromRoute] string text = "")
        {
            text = (text ?? string.Empty).ToLower();
            var results = new List<Dealer>();
            foreach (var item in _context.Dealer)
            {
                if (item.Id != 1 && item.Name.ToLower().Contains(text))
                {
                    results.Add(item);
                }
            }
            var dealers = results.Take(10);
            return Ok(dealers);
        }
        // GET: api/Dealer/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDealer([FromRoute] int id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var dealer = await _context.Dealer.SingleOrDefaultAsync(m => m.Id == id);

            if (dealer == null)
            {
                return NotFound();
            }

            ApplyBalances(new List<Dealer> { dealer });

            return Ok(dealer);
        }
        // DELETE: api/Dealer/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDealer([FromRoute] int id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (id == 1)
            {
                // The self/system dealer is not deletable.
                return NotFound();
            }

            var dealer = await _context.Dealer.SingleOrDefaultAsync(m => m.Id == id);
            if (dealer == null)
            {
                return NotFound();
            }

            _context.Dealer.Remove(dealer);
            await _context.SaveChangesAsync();

            return Ok(dealer);
        }


    }
}