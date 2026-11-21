"""Build separate, unscored guidance; never rewrite the source question bank."""
import json
from pathlib import Path

strategies = [
    ('Combine the starting amount and the amount added. Which operation finds the new total?', 'Pagsamahin ang unang dami at ang nadagdag. Anong operasyon ang tutulong upang makuha ang bagong kabuuan?'),
    ('Some items were used. Think about the starting amount and what was taken away to find what remains.', 'May mga bagay na nagamit. Isipin ang unang dami at ang nabawas upang malaman ang natira.'),
    ('Picture equal groups. Use the number of groups and the amount in each group to find the total.', 'Isipin ang magkakapantay na pangkat. Gamitin ang bilang ng pangkat at ang dami sa bawat pangkat upang malaman ang kabuuan.'),
    ('Share the total equally among the groups. Which operation tells you how much each group gets?', 'Hatiin nang pantay ang kabuuan sa mga pangkat. Anong operasyon ang tutulong upang malaman ang bahagi ng bawat pangkat?'),
    ('Compare the money at the start with the amount spent. Think about how to find the money remaining.', 'Ihambing ang perang hawak sa simula at ang ginastos. Isipin kung paano makukuha ang natirang pera.'),
    ('First combine both deliveries. Then account for the items given away. Check what remains.', 'Pagsamahin muna ang dalawang dumating na dami. Pagkatapos, ibawas ang mga ipinamigay. Suriin ang natira.'),
    ('Find the total in the equal groups first. Then include the extra items.', 'Kunin muna ang kabuuan sa magkakapantay na pangkat. Pagkatapos, isama ang mga nadagdag.'),
    ('Find the total in the equal groups first. Then take away the items used.', 'Kunin muna ang kabuuan sa magkakapantay na pangkat. Pagkatapos, ibawas ang mga nagamit.'),
    ('First share the total equally. Then add the extra amount to each group, rather than to the original total.', 'Hatiin muna nang pantay ang kabuuan. Pagkatapos, idagdag ang dagdag na dami sa bawat pangkat, hindi sa unang kabuuan.'),
    ('Find the total cost using the number of items and the price of each. Compare that cost with the payment to find the change.', 'Kunin ang kabuuang halaga gamit ang bilang ng binili at presyo ng bawat isa. Ihambing ito sa ibinayad upang malaman ang sukli.'),
    ('Find the total in the equal groups, include the extra items, and then take away those given out. Follow the story in order.', 'Kunin ang kabuuan sa magkakapantay na pangkat, isama ang nadagdag, at ibawas ang ipinamigay. Sundin ang pagkakasunod-sunod ng kuwento.'),
    ('Combine the original rows and the new rows. Each row has the same amount; use equal groups to find the total.', 'Pagsamahin ang unang mga hanay at ang mga bagong hanay. Pareho ang dami sa bawat hanay; gamitin ang magkakapantay na pangkat upang makuha ang kabuuan.'),
    ('Share as many whole items as possible equally. Check both the amount per team and the items left over; the leftover must be smaller than the number of teams.', 'Magbahagi nang pantay ng mga buong bagay. Suriin ang dami sa bawat pangkat at ang labis; dapat mas maliit ang labis kaysa sa bilang ng mga pangkat.'),
    ('Find the total cost of all sets first. Compare it with the budget: is money left, or is more needed? Find the difference.', 'Kunin muna ang kabuuang halaga ng lahat ng set. Ihambing ito sa badyet: may natira ba o may kulang? Kunin ang diperensiya.'),
    ('Find the planned total using equal rows. Compare that total with the amount actually set out to find the missing amount.', 'Kunin ang nakaplanong kabuuan gamit ang magkakapantay na hanay. Ihambing ito sa aktuwal na nailagay upang malaman ang kulang.'),
]
root = Path(__file__).resolve().parents[1]
bank = json.loads((root / 'assets/question_bank.json').read_text(encoding='utf-8'))
skills = [
    'Addition', 'Subtraction', 'Multiplication', 'Division', 'Money subtraction',
    'Two-step addition and subtraction', 'Multiplication and addition',
    'Multiplication and subtraction', 'Division and addition',
    'Multiplication and money subtraction',
    'Three-step multiplication, addition, and subtraction',
    'Multi-step addition and multiplication', 'Division with remainder',
    'Budget reasoning', 'Find the missing amount',
]
assert len(skills) == len(strategies)
lookup = dict(zip(skills, strategies))
hints = {}
for station in bank.values():
    for questions in station.values():
        for q in questions:
            hints[q['id']] = {
                lang: (('Focus on: ' if lang == 'en' else 'Pagtuunan ng pansin: ')
                       + q[lang].rsplit('. ', 1)[-1] + ' ' + lookup[q['skill']][i])
                for i, lang in enumerate(('en', 'fil'))
            }
(root / 'assets/question_hints.json').write_text(json.dumps(hints, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
