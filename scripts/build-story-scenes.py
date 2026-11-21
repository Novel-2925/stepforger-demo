"""Narrative adaptations of the Story Scenarios document; no quiz content."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
tutorials = json.loads((root / 'assets/tutorials.json').read_text(encoding='utf-8'))
scenes = {}

def scene(key, title, title_fil, turns):
    scenes[key] = {'title': title, 'titleFil': title_fil, 'turns': [
        {'speaker': who, 'en': en, 'fil': fil} for who, en, fil in turns
    ]}

scene('world:intro', 'The Community Fair Challenge', 'Ang Hamon sa Pagdiriwang ng Komunidad', [
    ('forge', 'Hi, builder! Welcome to StepForger! A community celebration is coming to Maglambing, Tagbina!', 'Kumusta, builder! Maligayang pagdating sa StepForger! Malapit na ang pagdiriwang ng komunidad sa Maglambing, Tagbina!'),
    ('student', 'A community celebration? That sounds exciting!', 'Pagdiriwang ng komunidad? Mukhang masaya iyan!'),
    ('forge', 'Families, teachers, community workers, and volunteers need help preparing supplies and checking their plans.', 'Kailangan ng mga pamilya, guro, kawani ng komunidad, at boluntaryo ng tulong sa paghahanda ng mga kagamitan at pagsuri ng mga plano.'),
    ('student', 'How can I help?', 'Paano ako makatutulong?'),
    ('forge', 'We will visit five places. Read each situation, find what is known and what we need to find, plan, solve, and check!', 'Bibisita tayo sa limang lugar. Basahin ang bawat sitwasyon, alamin ang mga detalye at ang hinahanap, magplano, lumutas, at magsuri!'),
    ('student', "Let's begin!", 'Magsimula na tayo!'),
    ('forge', 'Our first destination is Home. Nanay Rosa needs help organizing family supplies and a small budget!', 'Una nating pupuntahan ang Bahay. Kailangan ni Nanay Rosa ng tulong sa pag-aayos ng mga kagamitan ng pamilya at maliit na badyet!'),
])

intros = {
 'home': [
  ('npc', 'Good morning! Our family is preparing supplies for the community celebration. I have a list of things to buy, quantities to organize, and money to manage.', 'Magandang umaga! Naghahanda ang pamilya natin ng mga kagamitan para sa pagdiriwang ng komunidad. May listahan ako ng mga bibilhin, dami ng aayusin, at perang gagastusin.'),
  ('npc', 'The list is confusing. Can you help me check the totals before we leave?', 'Nakalilito ang listahan. Matutulungan mo ba akong suriin ang mga kabuuan bago tayo umalis?'),
  ('student', 'Yes, Nanay Rosa. Let us look at the list together!', 'Opo, Nanay Rosa. Tingnan po natin nang magkasama ang listahan!'),
  ('forge', 'Every good plan begins by understanding the problem. Let’s read the list, find the important information, and solve it one step at a time.', 'Nagsisimula ang mabuting plano sa pag-unawa sa problema. Basahin natin ang listahan, hanapin ang mahalagang impormasyon, at lutasin ito nang paisa-isang hakbang.'),
 ],
 'school': [
  ('npc', 'Our teacher and classmates are collecting supplies for the community celebration. Some bring notebooks, others bring food, and we are collecting money too.', 'Nangongolekta ang ating guro at mga kaklase ng mga kagamitan para sa pagdiriwang ng komunidad. May nagdadala ng kuwaderno, may pagkain, at nangongolekta rin tayo ng pera.'),
  ('npc', 'Can you help us organize the donations? We need to know how many items we have and how much money the class has collected.', 'Matutulungan mo ba kaming ayusin ang mga donasyon? Kailangan nating malaman ang dami ng mga bagay at ang perang nakolekta ng klase.'),
  ('student', "I'll help check the donations before they are delivered, Ma'am Santos!", "Tutulong po akong suriin ang mga donasyon bago ihatid ang mga ito, Ma'am Santos!"),
  ('forge', 'We need an accurate count and a clear summary. Read the list carefully, plan your steps, and check your work.', 'Kailangan natin ng tamang bilang at malinaw na buod. Basahing mabuti ang listahan, planuhin ang mga hakbang, at suriin ang iyong ginawa.'),
 ],
 'barangay': [
  ('npc', 'Our volunteers are preparing tables, food packs, decorations, and activity materials for the community celebration.', 'Naghahanda ang ating mga boluntaryo ng mga mesa, pakete ng pagkain, dekorasyon, at kagamitan para sa mga gawain sa pagdiriwang ng komunidad.'),
  ('npc', 'We have lists from the home and school. We need a careful planner. Please check the totals and help us use our supplies wisely.', 'May mga listahan tayo mula sa bahay at paaralan. Kailangan natin ng maingat na tagaplano. Pakisuri ang mga kabuuan at tulungan kaming gamitin nang wasto ang mga kagamitan.'),
  ('student', 'I can help combine the quantities and expenses, Kapitan Ramon!', 'Tutulong po akong pagsamahin ang mga dami at gastusin, Kapitan Ramon!'),
  ('forge', 'Let us plan the expenses, distribute supplies fairly, and check the event budget one step at a time.', 'Planuhin natin ang mga gastusin, ipamahagi nang patas ang mga kagamitan, at suriin ang badyet ng pagdiriwang nang paisa-isang hakbang.'),
 ],
 'church': [
  ('npc', 'Here near the church grounds, volunteers are arranging chairs and supplies at different tables for our community gathering.', 'Dito malapit sa simbahan, inaayos ng mga boluntaryo ang mga upuan at kagamitan sa iba’t ibang mesa para sa pagtitipon ng komunidad.'),
  ('npc', 'We are not sure whether the supplies will be enough. Can you help us finish the arrangement and check our calculations before everyone arrives?', 'Hindi pa natin tiyak kung sapat ang mga kagamitan. Matutulungan mo ba kaming tapusin ang pag-aayos at suriin ang mga kuwenta bago dumating ang lahat?'),
  ('student', 'Yes, Father Miguel. Let us check what every group needs!', 'Opo, Father Miguel. Suriin po natin ang kailangan ng bawat pangkat!'),
  ('forge', 'Think about the rows and groups, the supplies available, and what will remain after sharing.', 'Isipin ang mga hanay at pangkat, ang mga kagamitang mayroon, at ang matitira pagkatapos mamahagi.'),
 ],
 'libuacan': [
  ('npc', 'Welcome to Libuacan! The final delivery is here. Our volunteers need one last check of the delivered supplies and remaining funds.', 'Maligayang pagdating sa Libuacan! Narito na ang huling paghahatid. Kailangan ng ating mga boluntaryo ng huling pagsuri sa mga naihatid na kagamitan at natitirang pondo.'),
  ('npc', 'You have helped at every stop. Let’s carefully check the final numbers so we know everything is ready.', 'Nakatulong ka sa bawat lugar. Maingat nating suriin ang mga huling bilang upang matiyak na handa na ang lahat.'),
  ('student', 'I am ready, Mang Isko. Let us check the supplies and funds!', 'Handa na po ako, Mang Isko. Suriin po natin ang mga kagamitan at pondo!'),
  ('forge', 'Take your time. Work through each part, then check whether your final answer makes sense.', 'Huwag magmadali. Gawin ang bawat bahagi, at pagkatapos ay suriin kung makatuwiran ang iyong huling sagot.'),
 ],
}

thanks = {
 'home': ('Thank you! Our family has checked the supply list and is ready to prepare.', 'Salamat! Nasuri na ng pamilya natin ang listahan ng mga kagamitan at handa na tayong maghanda.'),
 'school': ('Thank you! Our class report is correct. We can send the supplies to the barangay hall.', 'Salamat! Tama na ang ulat ng klase. Maaari na nating ipadala ang mga kagamitan sa bulwagan ng barangay.'),
 'barangay': ('The plan is approved! Thank you for helping us use our supplies wisely.', 'Aprubado na ang plano! Salamat sa pagtulong na magamit nang wasto ang mga kagamitan.'),
 'church': ('Thank you! Our volunteers have finished preparing the gathering area.', 'Salamat! Natapos na ng ating mga boluntaryo ang paghahanda ng lugar ng pagtitipon.'),
 'libuacan': ('The delivery is complete! The community celebration can begin. Thank you for using mathematics to help everyone!', 'Kumpleto na ang paghahatid! Maaari nang magsimula ang pagdiriwang ng komunidad. Salamat sa paggamit ng matematika upang tulungan ang lahat!'),
}
transitions = {
 'home': ('Here is a note pointing to the school. Ma\'am Santos needs our help organizing the class donations!', 'May mensahe tayo para sa paaralan. Kailangan ni Ma\'am Santos ng tulong sa pag-aayos ng mga donasyon ng klase!'),
 'school': ('Our next destination is the Barangay Hall. Kapitan Ramon and the volunteers are preparing the event!', 'Susunod nating pupuntahan ang Bulwagan ng Barangay. Inihahanda ni Kapitan Ramon at ng mga boluntaryo ang pagdiriwang!'),
 'barangay': ('Let us join the volunteers going to the Church. Father Miguel needs help preparing the celebration area!', 'Sumama tayo sa mga boluntaryong pupunta sa Simbahan. Kailangan ni Father Miguel ng tulong sa paghahanda ng lugar ng pagdiriwang!'),
 'church': ('Our final destination is Libuacan. Mang Isko needs help checking the last delivery!', 'Ang huli nating pupuntahan ay Libuacan. Kailangan ni Mang Isko ng tulong sa pagsuri ng huling paghahatid!'),
 'libuacan': ('You solved each challenge one step at a time. You are a true StepForger!', 'Nalutas mo ang bawat hamon nang paisa-isang hakbang. Isa kang tunay na StepForger!'),
}
for station, turns in intros.items():
    source = tutorials[station]
    scene(f'{station}:intro', source['titleEn'], source['titleFil'], turns)
    for mode in ('easy', 'normal', 'hard'):
        scene(f'{station}:mode:{mode}', source['titleEn'], source['titleFil'], [
            ('forge', source['modes'][mode], source['tagalog']['modes'][mode]),
        ])
    scene(f'{station}:completion', 'Mission complete!' if station == 'libuacan' else 'Station complete!',
          'Tapos na ang misyon!' if station == 'libuacan' else 'Tapos na ang istasyon!', [
        ('npc', *thanks[station]),
        ('student', 'We did it together!', 'Nagawa natin ito nang sama-sama!'),
        ('forge', *transitions[station]),
    ])
(root / 'assets/story_scenes.json').write_text(json.dumps(scenes, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
