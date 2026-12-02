# Time-Management & Restaurant Game Blueprint

Design patterns distilled from classics like *Papa's Pizzeria*, *Good Pizza, Great Pizza*, *Cooking Fever*, and *Diner Dash*.

## 1. Spatial Pipeline (Left-to-Right Flow)

Arrange the kitchen so the player's eyes and hand naturally sweep in order:

1. **Top Strip — Customer Counter & Brass Ticket Rail**: Expressive customers arrive under the storefront awning, drop their visual order ticket on the rail, and display a color-coded patience bar.
2. **Center-Left — Prep Station**: Dough stack, sauces, cheese, recessed stainless topping bins, and the central marble assembly surface with optional half-and-half guides.
3. **Top-Right — Cooking Appliance (Wood-Fired Oven)**: Visible hearth slots where food visibly transforms from raw -> golden -> crispy -> burnt, each with a high-contrast radial or bar heat gauge.
4. **Bottom-Right — Finishing & Pass**: Cutting board (interactive swipe-to-slice + optional auto-slice upgrade), side/drink dispenser, and direct serve-to-customer action.

## 2. Progressive Complexity Curve

Introduce mechanics gradually across shifts so Day 1 feels effortless while Day 5+ demands exhilarating multi-tasking:

- **Day 1 (Warmup)**: 1 sauce (Marinara), Mozzarella, 3 iconic toppings (Pepperoni, Mushrooms, Fresh Basil), Golden bake, 4 or 6 slices. Generous patience.
- **Day 2 (Rhythm)**: Unlocks Black Olives & Bell Peppers + Crispy (Well-Done) bake requests + faster customer arrivals.
- **Day 3 (Precision)**: Unlocks Half-and-Half pizzas + Red Onion + 8-slice orders.
- **Day 4 (Artisan Rush)**: Unlocks Basil Pesto sauce + Italian Sausage + VIP Food Critics (higher accuracy bar, huge tips & bonus stars).
- **Day 5+ (Master Pizzaiolo)**: Unlocks Creamy Garlic White sauce + Jalapeños + Golden Pineapple + Rush Hour waves + Combo Fever challenges.

## 3. Multi-Axis Scoring Rubric

Score every served order transparently across four weighted dimensions (total 0–100%):

- **Ingredients & Split Accuracy (45%)**: Correct sauce, cheese, toppings, counts, and left/right half placement when requested; penalize missing or wrong toppings fairly.
- **Bake Precision (25%)**: Reward pulling the pizza inside the requested bake band (Light / Golden / Crispy); sharply penalize raw or burnt pizzas.
- **Slice Craft (15%)**: Exact slice count match (4, 6, or 8) with clean cuts.
- **Service Speed (15%)**: Remaining customer patience ratio at delivery time.

Map score to instant tiers:
- **92–100%**: `PERFECT!` (full base price + huge tip + streak +1 + large Fever boost)
- **75–91%**: `GREAT!` (full base price + good tip + streak +1 + medium Fever boost)
- **50–74%**: `OKAY` (partial tip, streak resets)
- **<50%**: `MESSY / BURNT` (minimal payout, customer frowns, streak resets)

## 4. Compelling Upgrade Economy

Every upgrade should feel immediately noticeable in the very next shift:

- **Capacity**: Extra oven decks (2 -> 3 -> 4 slots) dramatically unlock parallel throughput.
- **Forgiveness & Speed**: Brick Oven Upgrade (faster bake + wider sweet spot), Espresso Lounge (slower patience drain).
- **Automation / Comfort**: Auto-Sauce Swirler (1-click swirl), Topping Alignment Guide (subtle ghost targets), Golden Cutter (1-click precision slice).
- **Revenue Multipliers**: Artisanal Decor (+20% tips), Fizzy Soda Fountain (high-margin 1-click drink add-ons).
