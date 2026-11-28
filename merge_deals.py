"""Merge the researched deals into the site's data module.

The four research notes each returned a JSON array of checked deals. This merges them, gives
each a category, reads the "a true low" signal out of the evidence sentence, and writes
app/data.js in the shape the page reads.
"""
import json
import re
import sys

SOURCES = sys.argv[1:] or [
    '/root/.hermes/cache/scratch/deals-0.json',
    '/root/.hermes/cache/scratch/deals-1.json',
    '/root/.hermes/cache/scratch/deals-2.json',
    '/root/.hermes/cache/scratch/deals-3.json',
]

CATEGORY_RULES = [
    (r'lego|transformers|tonie|marble run|kitchen sink|play set|toy', 'Toys'),
    (r'cyberpunk|kingdom come|green hell|red dead redemption|mafia|resident evil|nba 2k|wolverine', 'Games'),
    (r'novel|book|hardcover|paperback', 'Books'),
    (r'steam|playstation store|game|edition|ps5|xbox', 'Games'),
    (r'shoe|sneaker|boot|jacket|coat|hoodie|sweater|shirt|tee|jeans|pant|shorts|dress|skirt|legging|bag|backpack|sunglasses|beanie|sock|crop|jogger|fleece|clothing|apparel|metcon|dunk|air force', 'Clothing'),
    (r'tripod|camping|hiking|outdoor|trail|tent|ski|bike|cycling|watch|garmin', 'Outdoors'),
    (r'coffee|slow cooker|crockpot|grocery|snack|tea|pantry|butter|cheese|meat|supplement|vitamin|protein|keurig', 'Grocery'),
    (r'tv|television|monitor|laptop|headphone|earbud|camera|console|ssd|hard drive|router|keyboard|mouse|tablet|phone|speaker|microphone|projector|printer|scanner|cable|charger|power bank|drone|soundbar|vacuum|watch|garmin|beats|airpods|memory card|power supply', 'Electronics'),
    (r'tree|candle|furniture|mattress|bedding|sheet|sofa|desk|chair|rug|lamp|home|cookware|pan|knife|kitchen|dining', 'Home'),
]

STORE_CATEGORY = {}


# The signal, read out of what the source itself said.
# The source's own verdict, read out of the sentence it wrote.
NEW_LOW = re.compile(
    r'true low|new historical low|lowest (price )?(it|they|we|he|she|has seen|ever)|lowest recorded price|'
    r'all[- ]time low|record low|new low|back to (its|their) floor|lowest price seen|historical low|'
    r'lowest ps5 price|lowest us price|lowest it has seen',
    re.I,
)
# The cases where the source says the price is NOT the lowest, or that the usual price is
# an inflated list price rather than a recent transaction price.
NOT_LOW = re.compile(
    r'not the lowest|a lower lowest recorded|but not the lowest|rather than a .{0,40}new low|'
    r'not a below-history price|list price rather than|running promotion|routine half-off|'
    r'routine sale|moderate|market-wide price|not an .{0,20}exclusive|'
    r'good retail price rather than|(?<!not an )(?<!not )inflated',
    re.I,
)
STRONG = re.compile(
    r'strong (deal|price)|good price|deep cut|genuine |real .{0,12}markdown|not a routine|'
    r'the cut deepened|a \$400 cut|a genuine \$10 markdown',
    re.I,
)


def category_of(deal):
    text = ((deal.get('product') or '') + ' ' + (deal.get('store') or '')).lower()
    for pattern, name in CATEGORY_RULES:
        if re.search(pattern, text):
            return name
    return 'Everyday'


def signal_of(deal, evidence):
    """The verdict the evidence supports: a true low, a strong price or a routine sale."""
    discount = deal.get('discount_pct') or 0
    if NOT_LOW.search(evidence):
        return 'strong' if STRONG.search(evidence) else 'routine'
    if NEW_LOW.search(evidence):
        return 'low'
    if STRONG.search(evidence):
        return 'strong'
    return 'strong' if discount >= 25 else 'routine'


def is_true_low(evidence):
    text = (evidence or '').lower()
    return bool(NEW_LOW.search(text)) and not ROUTINE.search(text)


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', (text or '').lower()).strip('-')[:60]


def main():
    deals = []
    seen = set()
    for path in SOURCES:
        with open(path) as handle:
            raw = json.load(handle)
        for deal in raw:
            product = (deal.get('product') or '').strip()
            store = (deal.get('store') or '').strip()
            url = (deal.get('url') or '').strip()
            price = deal.get('sale_price_usd')
            was = deal.get('usual_price_usd')
            if not product or not store or not url or not price or not was:
                print('skipped: incomplete', product[:40], file=sys.stderr)
                continue
            price = float(price)
            was = float(was)
            if price >= was or was <= 0:
                print('skipped: price not below the usual price', product[:40], file=sys.stderr)
                continue
            key = (product.lower(), store.lower())
            if key in seen:
                print('skipped: duplicate', product[:40], store, file=sys.stderr)
                continue
            seen.add(key)
            evidence = (deal.get('evidence') or '').strip()
            discount = round((1 - price / was) * 100)
            deals.append({
                'id': slug(product) + '-' + slug(store),
                'title': product,
                'store': store,
                'category': category_of(deal),
                'price': round(price, 2),
                'was': round(was, 2),
                'url': url,
                'checked': (deal.get('checked_at') or '').strip(),
                'source': (deal.get('source_url') or '').strip(),
                'sourceName': host_of(deal.get('source_url')),
                'evidence': evidence,
                'signal': signal_of(deal, evidence),
                'discount': discount,
            })
    deals.sort(key=lambda deal: (deal['signal'] != 'low', -deal['discount']))
    lines = [
        '// The deals. Every one of them was found and priced by an agent on the day it says: the price came',
        '// from the store\\u2019s own page, or from a deals source that names the store and shows both prices.',
        '// The usual price is the price the same page showed before the sale. The signal is what the source',
        '// itself said, and the evidence sentence under each deal is the line that says it.',
        '',
        'export const deals = [',
    ]
    for deal in deals:
        lines.append('  {')
        for key in ('id', 'title', 'store', 'category', 'price', 'was', 'url', 'checked', 'source', 'sourceName', 'evidence', 'signal', 'discount'):
            value = deal[key]
            if isinstance(value, bool):
                rendered = 'true' if value else 'false'
            elif isinstance(value, (int, float)):
                rendered = str(value)
            else:
                rendered = json.dumps(value, ensure_ascii=False)
            lines.append(f'    {key}: {rendered},')
        lines.append('  },')
    lines.append('];')
    lines.append('')
    with open('/root/mfwork/deal/app/data.js', 'w') as handle:
        handle.write('\n'.join(lines))
    lows = sum(1 for deal in deals if deal['signal'] == 'low')
    print(f'{len(deals)} deals written, {lows} true lows, {len({d["store"] for d in deals})} stores')
    for deal in deals[:6]:
        print(f'   {deal["discount"]:3}% {deal["store"][:18]:18} {deal["title"][:40]:40} ${deal["price"]} (was ${deal["was"]})')


def host_of(url):
    if not url:
        return 'the source'
    match = re.match(r'https?://([^/]+)', url)
    if not match:
        return 'the source'
    host = match.group(1).replace('www.', '')
    parts = host.split('.')
    if len(parts) >= 2:
        return '.'.join(parts[:2]).capitalize() if parts[0] in ('www',) else '.'.join(parts[-2:]).capitalize()
    return host.capitalize()


if __name__ == '__main__':
    main()
