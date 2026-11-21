// Story question bank (from "StepForger Complete Balanced All Stations").
// Each level has 3 versions; one is picked at random when the level opens.
// `answer` is the index of the correct option. Options are shuffled when shown.
import type { Mode, StationId } from '../types/game';

export interface StoryQuestion {
  lines: string[];
  options: string[];
  answer: number;
}

export interface StoryModeBank {
  title: string;
  speaker: string;
  intro: string;
  levels: StoryQuestion[][];
}

export const storyBank: Record<StationId, Record<Mode, StoryModeBank>> = {
 "home": {
  "easy": {
   "title": "Helping at Home",
   "speaker": "Mama",
   "intro": "Good morning, anak. Come here for a second. I need your help with a few things.",
   "levels": [
    [
     {
      "lines": [
       "I just got home from the market.",
       "I bought 2 packs of rice for ₱20 each and 3 packs of sugar for ₱10 each. How much did I spend in total?"
      ],
      "options": [
       "₱50",
       "₱60",
       "₱70",
       "₱80"
      ],
      "answer": 2
     },
     {
      "lines": [
       "I bought 3 packs of rice for ₱15 each and 2 packs of sugar for ₱12 each. How much did I spend in total?"
      ],
      "options": [
       "₱69",
       "₱79",
       "₱89",
       "₱99"
      ],
      "answer": 0
     },
     {
      "lines": [
       "I bought 4 packs of rice for ₱10 each and 2 packs of sugar for ₱15 each. How much did I spend in total?"
      ],
      "options": [
       "₱60",
       "₱70",
       "₱80",
       "₱90"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "You have ₱100. You bought 3 breads at ₱10 each and 4 eggs at ₱5 each. How much money is left?"
      ],
      "options": [
       "₱50",
       "₱60",
       "₱70",
       "₱80"
      ],
      "answer": 0
     },
     {
      "lines": [
       "You have ₱120. You bought 4 breads at ₱12 each and 5 eggs at ₱4 each. How much money is left?"
      ],
      "options": [
       "₱52",
       "₱62",
       "₱72",
       "₱82"
      ],
      "answer": 0
     },
     {
      "lines": [
       "You have ₱80. You bought 2 breads at ₱15 each and 6 eggs at ₱3 each. How much money is left?"
      ],
      "options": [
       "₱32",
       "₱42",
       "₱52",
       "₱62"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "We have 20 pieces of laundry. You hung 6 and your sibling hung 5. How many are still left?"
      ],
      "options": [
       "7",
       "8",
       "9",
       "10"
      ],
      "answer": 2
     },
     {
      "lines": [
       "We have 25 pieces of laundry. You hung 8 and your sibling hung 7. How many are still left?"
      ],
      "options": [
       "8",
       "9",
       "10",
       "11"
      ],
      "answer": 2
     },
     {
      "lines": [
       "We have 18 pieces of laundry. You hung 5 and your sibling hung 6. How many are still left?"
      ],
      "options": [
       "5",
       "6",
       "7",
       "8"
      ],
      "answer": 2
     }
    ],
    [
     {
      "lines": [
       "The container holds 10 liters. You poured 2 bottles of 2 L and 1 bottle of 3 L. How many more liters do we need?"
      ],
      "options": [
       "2 L",
       "3 L",
       "4 L",
       "5 L"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The container holds 12 liters. You poured 3 bottles of 2 L and 1 bottle of 3 L. How many more liters do we need?"
      ],
      "options": [
       "2 L",
       "3 L",
       "4 L",
       "5 L"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The container holds 15 liters. You poured 4 bottles of 2 L and 1 bottle of 3 L. How many more liters do we need?"
      ],
      "options": [
       "3 L",
       "4 L",
       "5 L",
       "6 L"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "You got 12 mangoes. You gave 4 to the neighbors. Share the rest equally with your cousin. How many does each get?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You got 14 mangoes. You gave 4 to the neighbors. Share the rest equally with your cousin. How many does each get?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You got 16 mangoes. You gave 6 to the neighbors. Share the rest equally with your cousin. How many does each get?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "normal": {
   "title": "Preparing for the Gathering",
   "speaker": "Papa",
   "intro": "Anak, the relatives are arriving this weekend. There’s still a lot to prepare. Can you help me?",
   "levels": [
    [
     {
      "lines": [
       "She needs 3 kilos of pork at ₱50 per kilo and 2 kilos of chicken at ₱40 per kilo. How much will all of that cost?"
      ],
      "options": [
       "₱230",
       "₱240",
       "₱250",
       "₱260"
      ],
      "answer": 0
     },
     {
      "lines": [
       "She needs 4 kilos of pork at ₱45 per kilo and 3 kilos of chicken at ₱30 per kilo. How much will all of that cost?"
      ],
      "options": [
       "₱270",
       "₱280",
       "₱290",
       "₱300"
      ],
      "answer": 0
     },
     {
      "lines": [
       "She needs 2 kilos of pork at ₱60 per kilo and 4 kilos of chicken at ₱35 per kilo. How much will all of that cost?"
      ],
      "options": [
       "₱250",
       "₱260",
       "₱270",
       "₱280"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Please buy 2 packs of soft drinks at ₱20 each and 3 packs of juice at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱15",
       "₱25",
       "₱35",
       "₱45"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please buy 3 packs of soft drinks at ₱18 each and 2 packs of juice at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱16",
       "₱26",
       "₱36",
       "₱46"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please buy 4 packs of soft drinks at ₱12 each and 2 packs of juice at ₱20 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱12",
       "₱22",
       "₱32",
       "₱42"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "We have 30 chairs. You already arranged 3 rows of 4 and 2 rows of 5. How many chairs are still left to arrange?"
      ],
      "options": [
       "8",
       "10",
       "12",
       "14"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We have 36 chairs. You already arranged 4 rows of 4 and 2 rows of 5. How many chairs are still left to arrange?"
      ],
      "options": [
       "8",
       "10",
       "12",
       "14"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We have 40 chairs. You already arranged 5 rows of 4 and 2 rows of 5. How many chairs are still left to arrange?"
      ],
      "options": [
       "8",
       "10",
       "12",
       "14"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 50 plates. We already have 15, aunt brought 12, uncle brought 10. How many more do we still need?"
      ],
      "options": [
       "10",
       "13",
       "15",
       "18"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 60 plates. We already have 20, aunt brought 15, uncle brought 12. How many more do we still need?"
      ],
      "options": [
       "10",
       "13",
       "15",
       "18"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 55 plates. We already have 18, aunt brought 14, uncle brought 11. How many more do we still need?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 40 puto. Each box holds 5. How many full boxes can we make, and how many will be left over?"
      ],
      "options": [
       "7 boxes, 5 left",
       "8 boxes, 0 left",
       "7 boxes, 0 left",
       "8 boxes, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 45 puto. Each box holds 5. How many full boxes can we make, and how many will be left over?"
      ],
      "options": [
       "8 boxes, 5 left",
       "9 boxes, 0 left",
       "8 boxes, 0 left",
       "9 boxes, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 50 puto. Each box holds 5. How many full boxes can we make, and how many will be left over?"
      ],
      "options": [
       "9 boxes, 5 left",
       "10 boxes, 0 left",
       "9 boxes, 0 left",
       "10 boxes, 5 left"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "hard": {
   "title": "Fiesta Preparations at Home",
   "speaker": "Mama",
   "intro": "Anak, the barangay fiesta is only a few days away. There’s still so much to prepare.",
   "levels": [
    [
     {
      "lines": [
       "I bought 5 kilos of rice at ₱25 per kilo, 4 kilos of sugar at ₱20 per kilo, and 3 packs of oil at ₱30 each. How much did I spend in total?"
      ],
      "options": [
       "₱295",
       "₱305",
       "₱315",
       "₱325"
      ],
      "answer": 0
     },
     {
      "lines": [
       "I bought 6 kilos of rice at ₱20 per kilo, 3 kilos of sugar at ₱25 per kilo, and 4 packs of oil at ₱25 each. How much did I spend in total?"
      ],
      "options": [
       "₱295",
       "₱305",
       "₱315",
       "₱325"
      ],
      "answer": 0
     },
     {
      "lines": [
       "I bought 4 kilos of rice at ₱30 per kilo, 5 kilos of sugar at ₱18 per kilo, and 2 packs of oil at ₱35 each. How much did I spend in total?"
      ],
      "options": [
       "₱280",
       "₱290",
       "₱300",
       "₱310"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "He received ₱500. He spent ₱150 on meat, ₱80 on vegetables, and ₱70 on spices. How much is left?"
      ],
      "options": [
       "₱180",
       "₱200",
       "₱220",
       "₱240"
      ],
      "answer": 1
     },
     {
      "lines": [
       "He received ₱600. He spent ₱180 on meat, ₱100 on vegetables, and ₱90 on spices. How much is left?"
      ],
      "options": [
       "₱210",
       "₱230",
       "₱250",
       "₱270"
      ],
      "answer": 1
     },
     {
      "lines": [
       "He received ₱450. He spent ₱120 on meat, ₱90 on vegetables, and ₱60 on spices. How much is left?"
      ],
      "options": [
       "₱160",
       "₱180",
       "₱200",
       "₱220"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need to wrap 40 suman. Each leaf wraps 5 pieces. We have 5 leaves. How many more leaves do we still need?"
      ],
      "options": [
       "2",
       "3",
       "4",
       "5"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need to wrap 48 suman. Each leaf wraps 6 pieces. We have 5 leaves. How many more leaves do we still need?"
      ],
      "options": [
       "2",
       "3",
       "4",
       "5"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need to wrap 36 suman. Each leaf wraps 4 pieces. We have 6 leaves. How many more leaves do we still need?"
      ],
      "options": [
       "2",
       "3",
       "4",
       "5"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We invited 25 guests. Each table seats 5 people. How many tables do we need, and how many extra seats will there be?"
      ],
      "options": [
       "5 tables, 0 extra",
       "4 tables, 5 extra",
       "5 tables, 5 extra",
       "6 tables, 0 extra"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We invited 32 guests. Each table seats 5 people. How many tables do we need, and how many extra seats will there be?"
      ],
      "options": [
       "6 tables, 2 extra",
       "7 tables, 0 extra",
       "6 tables, 0 extra",
       "7 tables, 3 extra"
      ],
      "answer": 3
     },
     {
      "lines": [
       "We invited 28 guests. Each table seats 5 people. How many tables do we need, and how many extra seats will there be?"
      ],
      "options": [
       "5 tables, 3 extra",
       "6 tables, 0 extra",
       "5 tables, 0 extra",
       "6 tables, 2 extra"
      ],
      "answer": 3
     }
    ],
    [
     {
      "lines": [
       "I got 2 sets of utensils at ₱50 each, 3 packs of plates at ₱20 each, and 4 packs of cups at ₱10 each. I paid with ₱250. How much change should I get?"
      ],
      "options": [
       "₱40",
       "₱50",
       "₱60",
       "₱70"
      ],
      "answer": 1
     },
     {
      "lines": [
       "I got 3 sets of utensils at ₱40 each, 2 packs of plates at ₱25 each, and 5 packs of cups at ₱8 each. I paid with ₱250. How much change should I get?"
      ],
      "options": [
       "₱30",
       "₱40",
       "₱50",
       "₱60"
      ],
      "answer": 1
     },
     {
      "lines": [
       "I got 2 sets of utensils at ₱40 each, 3 packs of plates at ₱20 each, and 4 packs of cups at ₱15 each. I paid with ₱250. How much change should I get?"
      ],
      "options": [
       "₱40",
       "₱50",
       "₱60",
       "₱70"
      ],
      "answer": 1
     }
    ]
   ]
  }
 },
 "school": {
  "easy": {
   "title": "Classroom Helper",
   "speaker": "Teacher",
   "intro": "Good morning. I need a few helpers today. Can you give me a hand with these?",
   "levels": [
    [
     {
      "lines": [
       "There are 20 students in our class. 8 of them are boys. How many are girls?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 24 students in our class. 10 of them are boys. How many are girls?"
      ],
      "options": [
       "12",
       "14",
       "16",
       "18"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 18 students in our class. 7 of them are boys. How many are girls?"
      ],
      "options": [
       "9",
       "11",
       "13",
       "15"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "I got 3 packs of notebooks at ₱15 each and 2 packs of pens at ₱10 each. How much did I spend?"
      ],
      "options": [
       "₱55",
       "₱65",
       "₱75",
       "₱85"
      ],
      "answer": 1
     },
     {
      "lines": [
       "I got 4 packs of notebooks at ₱12 each and 3 packs of pens at ₱8 each. How much did I spend?"
      ],
      "options": [
       "₱72",
       "₱82",
       "₱92",
       "₱102"
      ],
      "answer": 0
     },
     {
      "lines": [
       "I got 2 packs of notebooks at ₱20 each and 4 packs of pens at ₱5 each. How much did I spend?"
      ],
      "options": [
       "₱50",
       "₱60",
       "₱70",
       "₱80"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "You gathered 25 pieces of scrap paper. You already threw away 8. How many pieces are left?"
      ],
      "options": [
       "15",
       "17",
       "19",
       "21"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You gathered 30 pieces of scrap paper. You already threw away 11. How many pieces are left?"
      ],
      "options": [
       "17",
       "19",
       "21",
       "23"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You gathered 22 pieces of scrap paper. You already threw away 7. How many pieces are left?"
      ],
      "options": [
       "13",
       "15",
       "17",
       "19"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 30 chairs. We already have 18. How many more do we still need?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 35 chairs. We already have 22. How many more do we still need?"
      ],
      "options": [
       "11",
       "13",
       "15",
       "17"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 28 chairs. We already have 16. How many more do we still need?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 15 crayons. Divide them equally among 3 students. How many will each get?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 18 crayons. Divide them equally among 3 students. How many will each get?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 21 crayons. Divide them equally among 3 students. How many will each get?"
      ],
      "options": [
       "5",
       "6",
       "7",
       "8"
      ],
      "answer": 2
     }
    ]
   ]
  },
  "normal": {
   "title": "Class Project",
   "speaker": "Teacher",
   "intro": "Our class project for the school exhibit is coming up soon. I need your help with a few things.",
   "levels": [
    [
     {
      "lines": [
       "We need 40 sheets. We already have 15, and another group gave us 10. How many more do we still need?"
      ],
      "options": [
       "12",
       "15",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 50 sheets. We already have 20, and another group gave us 12. How many more do we still need?"
      ],
      "options": [
       "15",
       "18",
       "20",
       "22"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 45 sheets. We already have 18, and another group gave us 12. How many more do we still need?"
      ],
      "options": [
       "12",
       "15",
       "18",
       "20"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Please get 3 packs of glue at ₱15 each and 2 packs of scissors at ₱20 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱15",
       "₱25",
       "₱35",
       "₱45"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 4 packs of glue at ₱12 each and 2 packs of scissors at ₱18 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱16",
       "₱26",
       "₱36",
       "₱46"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 2 packs of glue at ₱20 each and 3 packs of scissors at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱15",
       "₱25",
       "₱35",
       "₱45"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "There are 24 students. If we put them into teams of 4, how many teams can we form?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 30 students. If we put them into teams of 5, how many teams can we form?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 28 students. If we put them into teams of 4, how many teams can we form?"
      ],
      "options": [
       "5",
       "6",
       "7",
       "8"
      ],
      "answer": 2
     }
    ],
    [
     {
      "lines": [
       "We raised ₱200. We spent ₱60 on materials and ₱40 on transportation. How much is left?"
      ],
      "options": [
       "₱80",
       "₱100",
       "₱120",
       "₱140"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We raised ₱250. We spent ₱80 on materials and ₱50 on transportation. How much is left?"
      ],
      "options": [
       "₱100",
       "₱120",
       "₱140",
       "₱160"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We raised ₱180. We spent ₱50 on materials and ₱40 on transportation. How much is left?"
      ],
      "options": [
       "₱70",
       "₱90",
       "₱110",
       "₱130"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 36 medals. Each box holds 6. How many full boxes can we make, and how many medals will be left?"
      ],
      "options": [
       "5 boxes, 6 left",
       "6 boxes, 0 left",
       "5 boxes, 0 left",
       "6 boxes, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 42 medals. Each box holds 6. How many full boxes can we make, and how many medals will be left?"
      ],
      "options": [
       "6 boxes, 6 left",
       "7 boxes, 0 left",
       "6 boxes, 0 left",
       "7 boxes, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 48 medals. Each box holds 6. How many full boxes can we make, and how many medals will be left?"
      ],
      "options": [
       "7 boxes, 6 left",
       "8 boxes, 0 left",
       "7 boxes, 0 left",
       "8 boxes, 6 left"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "hard": {
   "title": "School Foundation Day",
   "speaker": "Teacher",
   "intro": "Foundation Day is almost here. There’s still a lot to prepare. I need your careful help with these.",
   "levels": [
    [
     {
      "lines": [
       "They ordered 20 medals at ₱15 each, 15 certificates at ₱5 each, and 5 trophies at ₱40 each. How much is the total?"
      ],
      "options": [
       "₱555",
       "₱575",
       "₱595",
       "₱615"
      ],
      "answer": 1
     },
     {
      "lines": [
       "They ordered 25 medals at ₱12 each, 10 certificates at ₱8 each, and 4 trophies at ₱50 each. How much is the total?"
      ],
      "options": [
       "₱560",
       "₱580",
       "₱600",
       "₱620"
      ],
      "answer": 1
     },
     {
      "lines": [
       "They ordered 15 medals at ₱20 each, 20 certificates at ₱4 each, and 6 trophies at ₱30 each. How much is the total?"
      ],
      "options": [
       "₱560",
       "₱580",
       "₱600",
       "₱620"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "The budget is ₱1 000. They spent ₱300 on food, ₱200 on decorations, and ₱150 on the sound system. How much is left?"
      ],
      "options": [
       "₱300",
       "₱350",
       "₱400",
       "₱450"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱1 200. They spent ₱350 on food, ₱250 on decorations, and ₱180 on the sound system. How much is left?"
      ],
      "options": [
       "₱400",
       "₱420",
       "₱440",
       "₱460"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱900. They spent ₱250 on food, ₱180 on decorations, and ₱120 on the sound system. How much is left?"
      ],
      "options": [
       "₱320",
       "₱350",
       "₱380",
       "₱410"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 48 students. They will form lines of 8. How many complete lines can we make, and how many students will be left over?"
      ],
      "options": [
       "5 lines, 8 left",
       "6 lines, 0 left",
       "5 lines, 0 left",
       "6 lines, 8 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 56 students. They will form lines of 8. How many complete lines can we make, and how many students will be left over?"
      ],
      "options": [
       "6 lines, 8 left",
       "7 lines, 0 left",
       "6 lines, 0 left",
       "7 lines, 8 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 40 students. They will form lines of 5. How many complete lines can we make, and how many students will be left over?"
      ],
      "options": [
       "7 lines, 5 left",
       "8 lines, 0 left",
       "7 lines, 0 left",
       "8 lines, 5 left"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 60 pieces of ribbon. Each roll has 10 pieces, and we already have 3 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "2",
       "3",
       "4",
       "5"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 80 pieces of ribbon. Each roll has 10 pieces, and we already have 4 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 70 pieces of ribbon. Each roll has 10 pieces, and we already have 5 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "1",
       "2",
       "3",
       "4"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Class A raised ₱150, Class B raised ₱120, and Class C raised ₱180. They spent ₱250. How much is left altogether?"
      ],
      "options": [
       "₱180",
       "₱200",
       "₱220",
       "₱240"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Class A raised ₱200, Class B raised ₱150, and Class C raised ₱160. They spent ₱300. How much is left altogether?"
      ],
      "options": [
       "₱190",
       "₱210",
       "₱230",
       "₱250"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Class A raised ₱180, Class B raised ₱140, and Class C raised ₱170. They spent ₱280. How much is left altogether?"
      ],
      "options": [
       "₱190",
       "₱210",
       "₱230",
       "₱250"
      ],
      "answer": 1
     }
    ]
   ]
  }
 },
 "barangay": {
  "easy": {
   "title": "Barangay Helper",
   "speaker": "Barangay Captain",
   "intro": "Good morning. Thank you for coming to help today. I have a few things I need you to check.",
   "levels": [
    [
     {
      "lines": [
       "There are 25 people waiting. 9 of them have already been helped. How many are still waiting?"
      ],
      "options": [
       "14",
       "16",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 30 people waiting. 12 of them have already been helped. How many are still waiting?"
      ],
      "options": [
       "16",
       "18",
       "20",
       "22"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 22 people waiting. 8 of them have already been helped. How many are still waiting?"
      ],
      "options": [
       "12",
       "14",
       "16",
       "18"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We got 3 packs of ballpens at ₱15 each and 2 packs of paper at ₱20 each. How much did we spend?"
      ],
      "options": [
       "₱75",
       "₱85",
       "₱95",
       "₱105"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We got 4 packs of ballpens at ₱12 each and 3 packs of paper at ₱15 each. How much did we spend?"
      ],
      "options": [
       "₱93",
       "₱103",
       "₱113",
       "₱123"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We got 2 packs of ballpens at ₱18 each and 4 packs of paper at ₱12 each. How much did we spend?"
      ],
      "options": [
       "₱84",
       "₱94",
       "₱104",
       "₱114"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "There are 20 relief packs. You already gave 6 to one sitio and 5 to another. How many packs are left?"
      ],
      "options": [
       "7",
       "9",
       "11",
       "13"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 28 relief packs. You already gave 9 to one sitio and 7 to another. How many packs are left?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 24 relief packs. You already gave 8 to one sitio and 6 to another. How many packs are left?"
      ],
      "options": [
       "8",
       "10",
       "12",
       "14"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 20 chairs. 12 of them are already taken. How many chairs are still free?"
      ],
      "options": [
       "6",
       "8",
       "10",
       "12"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 25 chairs. 14 of them are already taken. How many chairs are still free?"
      ],
      "options": [
       "9",
       "11",
       "13",
       "15"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 18 chairs. 10 of them are already taken. How many chairs are still free?"
      ],
      "options": [
       "6",
       "8",
       "10",
       "12"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 16 bottles of water. You and your friend will share them equally. How many will each of you get?"
      ],
      "options": [
       "6",
       "7",
       "8",
       "9"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 20 bottles of water. You and your friend will share them equally. How many will each of you get?"
      ],
      "options": [
       "8",
       "9",
       "10",
       "11"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 14 bottles of water. You and your friend will share them equally. How many will each of you get?"
      ],
      "options": [
       "5",
       "6",
       "7",
       "8"
      ],
      "answer": 2
     }
    ]
   ]
  },
  "normal": {
   "title": "Community Meeting",
   "speaker": "Barangay Secretary",
   "intro": "We have a community meeting later this afternoon. I need your help preparing a few things.",
   "levels": [
    [
     {
      "lines": [
       "We expect 40 people. 15 have arrived and 8 more just came in. How many are still expected?"
      ],
      "options": [
       "15",
       "17",
       "19",
       "21"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We expect 50 people. 18 have arrived and 10 more just came in. How many are still expected?"
      ],
      "options": [
       "20",
       "22",
       "24",
       "26"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We expect 35 people. 12 have arrived and 9 more just came in. How many are still expected?"
      ],
      "options": [
       "12",
       "14",
       "16",
       "18"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Please get 3 packs of biscuits at ₱20 each and 2 packs of juice at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱10",
       "₱20",
       "₱30",
       "₱40"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 4 packs of biscuits at ₱15 each and 3 packs of juice at ₱12 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱4",
       "₱14",
       "₱24",
       "₱34"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 2 packs of biscuits at ₱25 each and 4 packs of juice at ₱10 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱10",
       "₱20",
       "₱30",
       "₱40"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "We need 40 chairs. We already have 18 and borrowed 10 more. How many are still needed?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 50 chairs. We already have 22 and borrowed 12 more. How many are still needed?"
      ],
      "options": [
       "14",
       "16",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 45 chairs. We already have 20 and borrowed 11 more. How many are still needed?"
      ],
      "options": [
       "12",
       "14",
       "16",
       "18"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "The budget is ₱300. We spent ₱100 on snacks and ₱80 on transportation. How much is left?"
      ],
      "options": [
       "₱100",
       "₱120",
       "₱140",
       "₱160"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱350. We spent ₱120 on snacks and ₱90 on transportation. How much is left?"
      ],
      "options": [
       "₱120",
       "₱140",
       "₱160",
       "₱180"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱280. We spent ₱90 on snacks and ₱70 on transportation. How much is left?"
      ],
      "options": [
       "₱100",
       "₱120",
       "₱140",
       "₱160"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 36 information sheets. Each folder holds 6. How many full folders can we make, and how many sheets will be left?"
      ],
      "options": [
       "5 folders, 6 left",
       "6 folders, 0 left",
       "5 folders, 0 left",
       "6 folders, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 42 information sheets. Each folder holds 6. How many full folders can we make, and how many sheets will be left?"
      ],
      "options": [
       "6 folders, 6 left",
       "7 folders, 0 left",
       "6 folders, 0 left",
       "7 folders, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 48 information sheets. Each folder holds 6. How many full folders can we make, and how many sheets will be left?"
      ],
      "options": [
       "7 folders, 6 left",
       "8 folders, 0 left",
       "7 folders, 0 left",
       "8 folders, 6 left"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "hard": {
   "title": "Barangay Project",
   "speaker": "Barangay Captain",
   "intro": "We’re starting a community project. The numbers are a little larger this time. I need you to be careful.",
   "levels": [
    [
     {
      "lines": [
       "We got 5 sacks of cement at ₱40 each, 20 hollow blocks at ₱8 each, and 4 bags of sand at ₱25 each. How much is the total?"
      ],
      "options": [
       "₱460",
       "₱480",
       "₱500",
       "₱520"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We got 6 sacks of cement at ₱35 each, 15 hollow blocks at ₱10 each, and 5 bags of sand at ₱20 each. How much is the total?"
      ],
      "options": [
       "₱460",
       "₱480",
       "₱500",
       "₱520"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We got 4 sacks of cement at ₱45 each, 25 hollow blocks at ₱6 each, and 3 bags of sand at ₱30 each. How much is the total?"
      ],
      "options": [
       "₱420",
       "₱440",
       "₱460",
       "₱480"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "The budget is ₱1 000. We spent ₱350 on materials, ₱200 on labor, and ₱150 on transportation. How much is left?"
      ],
      "options": [
       "₱280",
       "₱300",
       "₱320",
       "₱340"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱1 200. We spent ₱400 on materials, ₱250 on labor, and ₱180 on transportation. How much is left?"
      ],
      "options": [
       "₱350",
       "₱370",
       "₱390",
       "₱410"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱900. We spent ₱300 on materials, ₱180 on labor, and ₱120 on transportation. How much is left?"
      ],
      "options": [
       "₱280",
       "₱300",
       "₱320",
       "₱340"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 50 residents. They will be served in groups of 5. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "9 groups, 5 left",
       "10 groups, 0 left",
       "9 groups, 0 left",
       "10 groups, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 60 residents. They will be served in groups of 6. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "9 groups, 6 left",
       "10 groups, 0 left",
       "9 groups, 0 left",
       "10 groups, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 45 residents. They will be served in groups of 5. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "8 groups, 5 left",
       "9 groups, 0 left",
       "8 groups, 0 left",
       "9 groups, 5 left"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 80 meters of rope. Each roll has 10 meters, and we already have 4 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 100 meters of rope. Each roll has 10 meters, and we already have 5 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 70 meters of rope. Each roll has 10 meters, and we already have 3 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Sitio A gave ₱150, Sitio B gave ₱180, and Sitio C gave ₱120. They used ₱300. How much is left altogether?"
      ],
      "options": [
       "₱140",
       "₱150",
       "₱160",
       "₱170"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Sitio A gave ₱200, Sitio B gave ₱150, and Sitio C gave ₱160. They used ₱350. How much is left altogether?"
      ],
      "options": [
       "₱140",
       "₱160",
       "₱180",
       "₱200"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Sitio A gave ₱180, Sitio B gave ₱140, and Sitio C gave ₱130. They used ₱280. How much is left altogether?"
      ],
      "options": [
       "₱150",
       "₱170",
       "₱190",
       "₱210"
      ],
      "answer": 1
     }
    ]
   ]
  }
 },
 "church": {
  "easy": {
   "title": "Church Helper",
   "speaker": "Father",
   "intro": "Good morning, anak. Thank you for helping at the church today. I have a few things I need you to check.",
   "levels": [
    [
     {
      "lines": [
       "There were 20 people earlier. 8 more just came in. How many people are there now?"
      ],
      "options": [
       "26",
       "28",
       "30",
       "32"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 18 people earlier. 9 more just came in. How many people are there now?"
      ],
      "options": [
       "25",
       "27",
       "29",
       "31"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 25 people earlier. 7 more just came in. How many people are there now?"
      ],
      "options": [
       "30",
       "32",
       "34",
       "36"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We got 2 packs of candles at ₱20 each and 3 packs of flowers at ₱15 each. How much did we spend?"
      ],
      "options": [
       "₱75",
       "₱85",
       "₱95",
       "₱105"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We got 3 packs of candles at ₱18 each and 2 packs of flowers at ₱20 each. How much did we spend?"
      ],
      "options": [
       "₱84",
       "₱94",
       "₱104",
       "₱114"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We got 4 packs of candles at ₱12 each and 2 packs of flowers at ₱25 each. How much did we spend?"
      ],
      "options": [
       "₱88",
       "₱98",
       "₱108",
       "₱118"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There were 25 hymn books. 8 have already been distributed. How many are still on the shelf?"
      ],
      "options": [
       "15",
       "17",
       "19",
       "21"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 30 hymn books. 11 have already been distributed. How many are still on the shelf?"
      ],
      "options": [
       "17",
       "19",
       "21",
       "23"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 22 hymn books. 7 have already been distributed. How many are still on the shelf?"
      ],
      "options": [
       "13",
       "15",
       "17",
       "19"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 20 chairs in the row. 8 of them are empty. How many chairs are occupied?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 25 chairs in the row. 9 of them are empty. How many chairs are occupied?"
      ],
      "options": [
       "14",
       "16",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 18 chairs in the row. 6 of them are empty. How many chairs are occupied?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 18 hosts. You and your two friends will share them equally. How many will each get?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 24 hosts. You and your two friends will share them equally. How many will each get?"
      ],
      "options": [
       "6",
       "7",
       "8",
       "9"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 15 hosts. You and your two friends will share them equally. How many will each get?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 2
     }
    ]
   ]
  },
  "normal": {
   "title": "Sunday Mass Preparation",
   "speaker": "Catechist",
   "intro": "Sunday mass is coming. We still have a few things to prepare. Can you help me?",
   "levels": [
    [
     {
      "lines": [
       "We expect 50 people. 18 have arrived and 12 more just came. How many are still expected?"
      ],
      "options": [
       "18",
       "20",
       "22",
       "24"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We expect 60 people. 22 have arrived and 15 more just came. How many are still expected?"
      ],
      "options": [
       "20",
       "23",
       "25",
       "28"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We expect 45 people. 15 have arrived and 10 more just came. How many are still expected?"
      ],
      "options": [
       "18",
       "20",
       "22",
       "24"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Please get 2 packs of hosts at ₱25 each and 3 packs of wine at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱5",
       "₱15",
       "₱25",
       "₱35"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 3 packs of hosts at ₱20 each and 2 packs of wine at ₱18 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱4",
       "₱14",
       "₱24",
       "₱34"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 4 packs of hosts at ₱15 each and 2 packs of wine at ₱20 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱0",
       "₱10",
       "₱20",
       "₱30"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "We need 40 chairs. We already have 15 and borrowed 10 more. How many are still needed?"
      ],
      "options": [
       "12",
       "15",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 50 chairs. We already have 20 and borrowed 12 more. How many are still needed?"
      ],
      "options": [
       "15",
       "18",
       "20",
       "22"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 35 chairs. We already have 12 and borrowed 10 more. How many are still needed?"
      ],
      "options": [
       "10",
       "13",
       "15",
       "18"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We collected ₱400. We used ₱120 for candles and ₱80 for flowers. How much is left?"
      ],
      "options": [
       "₱180",
       "₱200",
       "₱220",
       "₱240"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We collected ₱450. We used ₱150 for candles and ₱90 for flowers. How much is left?"
      ],
      "options": [
       "₱190",
       "₱210",
       "₱230",
       "₱250"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We collected ₱350. We used ₱100 for candles and ₱70 for flowers. How much is left?"
      ],
      "options": [
       "₱160",
       "₱180",
       "₱200",
       "₱220"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 40 prayer books. Each box holds 5. How many full boxes can we make, and how many books will be left?"
      ],
      "options": [
       "7 boxes, 5 left",
       "8 boxes, 0 left",
       "7 boxes, 0 left",
       "8 boxes, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 45 prayer books. Each box holds 5. How many full boxes can we make, and how many books will be left?"
      ],
      "options": [
       "8 boxes, 5 left",
       "9 boxes, 0 left",
       "8 boxes, 0 left",
       "9 boxes, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 50 prayer books. Each box holds 5. How many full boxes can we make, and how many books will be left?"
      ],
      "options": [
       "9 boxes, 5 left",
       "10 boxes, 0 left",
       "9 boxes, 0 left",
       "10 boxes, 5 left"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "hard": {
   "title": "Parish Fiesta",
   "speaker": "Father",
   "intro": "The parish fiesta is near. There’s still a lot to prepare. I need your careful help.",
   "levels": [
    [
     {
      "lines": [
       "We ordered 30 candles at ₱12 each, 20 flower arrangements at ₱15 each, and 5 boxes of hosts at ₱25 each. How much is the total?"
      ],
      "options": [
       "₱785",
       "₱805",
       "₱825",
       "₱845"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We ordered 25 candles at ₱15 each, 15 flower arrangements at ₱18 each, and 4 boxes of hosts at ₱30 each. How much is the total?"
      ],
      "options": [
       "₱765",
       "₱785",
       "₱805",
       "₱825"
      ],
      "answer": 0
     },
     {
      "lines": [
       "We ordered 40 candles at ₱10 each, 18 flower arrangements at ₱12 each, and 6 boxes of hosts at ₱20 each. How much is the total?"
      ],
      "options": [
       "₱736",
       "₱756",
       "₱776",
       "₱796"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "The budget is ₱1 500. We spent ₱400 on food, ₱250 on decorations, and ₱180 on the sound system. How much is left?"
      ],
      "options": [
       "₱650",
       "₱670",
       "₱690",
       "₱710"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱1 800. We spent ₱500 on food, ₱300 on decorations, and ₱220 on the sound system. How much is left?"
      ],
      "options": [
       "₱760",
       "₱780",
       "₱800",
       "₱820"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱1 200. We spent ₱350 on food, ₱200 on decorations, and ₱150 on the sound system. How much is left?"
      ],
      "options": [
       "₱480",
       "₱500",
       "₱520",
       "₱540"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 60 people for the procession. They will form lines of 6. How many complete lines can we make, and how many people will be left over?"
      ],
      "options": [
       "9 lines, 6 left",
       "10 lines, 0 left",
       "9 lines, 0 left",
       "10 lines, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 72 people for the procession. They will form lines of 8. How many complete lines can we make, and how many people will be left over?"
      ],
      "options": [
       "8 lines, 8 left",
       "9 lines, 0 left",
       "8 lines, 0 left",
       "9 lines, 8 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 50 people for the procession. They will form lines of 5. How many complete lines can we make, and how many people will be left over?"
      ],
      "options": [
       "9 lines, 5 left",
       "10 lines, 0 left",
       "9 lines, 0 left",
       "10 lines, 5 left"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 80 pieces of ribbon. Each roll has 10 pieces, and we already have 4 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 100 pieces of ribbon. Each roll has 10 pieces, and we already have 6 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 70 pieces of ribbon. Each roll has 10 pieces, and we already have 3 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Morning mass collected ₱200, noon mass collected ₱180, and afternoon mass collected ₱150. They used ₱300. How much is left altogether?"
      ],
      "options": [
       "₱210",
       "₱230",
       "₱250",
       "₱270"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Morning mass collected ₱250, noon mass collected ₱200, and afternoon mass collected ₱180. They used ₱350. How much is left altogether?"
      ],
      "options": [
       "₱260",
       "₱280",
       "₱300",
       "₱320"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Morning mass collected ₱180, noon mass collected ₱160, and afternoon mass collected ₱140. They used ₱280. How much is left altogether?"
      ],
      "options": [
       "₱180",
       "₱200",
       "₱220",
       "₱240"
      ],
      "answer": 1
     }
    ]
   ]
  }
 },
 "libuacan": {
  "easy": {
   "title": "First Visit to Libuacan",
   "speaker": "Manong",
   "intro": "Welcome to Libuacan. Thank you for helping today. I have a few things I need you to check.",
   "levels": [
    [
     {
      "lines": [
       "There were 20 visitors earlier. 7 of them already left. How many are still here?"
      ],
      "options": [
       "11",
       "13",
       "15",
       "17"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 25 visitors earlier. 9 of them already left. How many are still here?"
      ],
      "options": [
       "14",
       "16",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 18 visitors earlier. 6 of them already left. How many are still here?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "I got 3 packs of local snacks at ₱15 each and 2 bottles of water at ₱10 each. How much did I spend?"
      ],
      "options": [
       "₱55",
       "₱65",
       "₱75",
       "₱85"
      ],
      "answer": 1
     },
     {
      "lines": [
       "I got 4 packs of local snacks at ₱12 each and 3 bottles of water at ₱8 each. How much did I spend?"
      ],
      "options": [
       "₱72",
       "₱82",
       "₱92",
       "₱102"
      ],
      "answer": 0
     },
     {
      "lines": [
       "I got 2 packs of local snacks at ₱20 each and 4 bottles of water at ₱5 each. How much did I spend?"
      ],
      "options": [
       "₱50",
       "₱60",
       "₱70",
       "₱80"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "You got 20 stones. You kept 8 and gave the rest to your friend. How many did your friend get?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You got 25 stones. You kept 10 and gave the rest to your friend. How many did your friend get?"
      ],
      "options": [
       "13",
       "15",
       "17",
       "19"
      ],
      "answer": 1
     },
     {
      "lines": [
       "You got 18 stones. You kept 7 and gave the rest to your friend. How many did your friend get?"
      ],
      "options": [
       "9",
       "11",
       "13",
       "15"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 20 seats under the trees. 8 of them are already taken. How many seats are still free?"
      ],
      "options": [
       "10",
       "12",
       "14",
       "16"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 25 seats under the trees. 11 of them are already taken. How many seats are still free?"
      ],
      "options": [
       "12",
       "14",
       "16",
       "18"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 18 seats under the trees. 7 of them are already taken. How many seats are still free?"
      ],
      "options": [
       "9",
       "11",
       "13",
       "15"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 16 local fruits. You and your cousin will share them equally. How many will each of you get?"
      ],
      "options": [
       "6",
       "7",
       "8",
       "9"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 20 local fruits. You and your cousin will share them equally. How many will each of you get?"
      ],
      "options": [
       "8",
       "9",
       "10",
       "11"
      ],
      "answer": 2
     },
     {
      "lines": [
       "There are 14 local fruits. You and your cousin will share them equally. How many will each of you get?"
      ],
      "options": [
       "5",
       "6",
       "7",
       "8"
      ],
      "answer": 2
     }
    ]
   ]
  },
  "normal": {
   "title": "Helping at Libuacan",
   "speaker": "Ate",
   "intro": "Thank you for coming back to help. I need your help with a few things today.",
   "levels": [
    [
     {
      "lines": [
       "There were 40 visitors. 12 left in the morning and 8 more left in the afternoon. How many are still here?"
      ],
      "options": [
       "18",
       "20",
       "22",
       "24"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 50 visitors. 15 left in the morning and 10 more left in the afternoon. How many are still here?"
      ],
      "options": [
       "22",
       "25",
       "28",
       "30"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There were 35 visitors. 10 left in the morning and 7 more left in the afternoon. How many are still here?"
      ],
      "options": [
       "16",
       "18",
       "20",
       "22"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Please get 3 packs of dried fish at ₱20 each and 2 packs of local sweets at ₱15 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱10",
       "₱20",
       "₱30",
       "₱40"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 4 packs of dried fish at ₱15 each and 3 packs of local sweets at ₱12 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱4",
       "₱14",
       "₱24",
       "₱34"
      ],
      "answer": 0
     },
     {
      "lines": [
       "Please get 2 packs of dried fish at ₱25 each and 4 packs of local sweets at ₱10 each. Here’s ₱100. How much change should you bring back?"
      ],
      "options": [
       "₱10",
       "₱20",
       "₱30",
       "₱40"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "We need 40 chairs. We already have 15 and borrowed 10 more. How many are still needed?"
      ],
      "options": [
       "12",
       "15",
       "18",
       "20"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 50 chairs. We already have 20 and borrowed 12 more. How many are still needed?"
      ],
      "options": [
       "15",
       "18",
       "20",
       "22"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 35 chairs. We already have 12 and borrowed 10 more. How many are still needed?"
      ],
      "options": [
       "10",
       "13",
       "15",
       "18"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We collected ₱300. We spent ₱100 on maintenance and ₱70 on supplies. How much is left?"
      ],
      "options": [
       "₱110",
       "₱130",
       "₱150",
       "₱170"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We collected ₱350. We spent ₱120 on maintenance and ₱80 on supplies. How much is left?"
      ],
      "options": [
       "₱130",
       "₱150",
       "₱170",
       "₱190"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We collected ₱280. We spent ₱90 on maintenance and ₱60 on supplies. How much is left?"
      ],
      "options": [
       "₱110",
       "₱130",
       "₱150",
       "₱170"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 40 local products. Each bag holds 5. How many full bags can we make, and how many products will be left?"
      ],
      "options": [
       "7 bags, 5 left",
       "8 bags, 0 left",
       "7 bags, 0 left",
       "8 bags, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 45 local products. Each bag holds 5. How many full bags can we make, and how many products will be left?"
      ],
      "options": [
       "8 bags, 5 left",
       "9 bags, 0 left",
       "8 bags, 0 left",
       "9 bags, 5 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 50 local products. Each bag holds 5. How many full bags can we make, and how many products will be left?"
      ],
      "options": [
       "9 bags, 5 left",
       "10 bags, 0 left",
       "9 bags, 0 left",
       "10 bags, 5 left"
      ],
      "answer": 1
     }
    ]
   ]
  },
  "hard": {
   "title": "Libuacan Community Day",
   "speaker": "Manong",
   "intro": "It’s Community Day here at Libuacan. The numbers are a little higher this time. I need your careful help.",
   "levels": [
    [
     {
      "lines": [
       "They got 5 packs of local products at ₱30 each, 4 packs of drinks at ₱15 each, and 3 packs of snacks at ₱20 each. How much is the total?"
      ],
      "options": [
       "₱270",
       "₱290",
       "₱310",
       "₱330"
      ],
      "answer": 0
     },
     {
      "lines": [
       "They got 6 packs of local products at ₱25 each, 5 packs of drinks at ₱12 each, and 4 packs of snacks at ₱18 each. How much is the total?"
      ],
      "options": [
       "₱282",
       "₱302",
       "₱322",
       "₱342"
      ],
      "answer": 0
     },
     {
      "lines": [
       "They got 4 packs of local products at ₱35 each, 3 packs of drinks at ₱20 each, and 5 packs of snacks at ₱15 each. How much is the total?"
      ],
      "options": [
       "₱275",
       "₱295",
       "₱315",
       "₱335"
      ],
      "answer": 0
     }
    ],
    [
     {
      "lines": [
       "The budget is ₱1 000. They spent ₱300 on food, ₱200 on decorations, and ₱150 on transportation. How much is left?"
      ],
      "options": [
       "₱330",
       "₱350",
       "₱370",
       "₱390"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱1 200. They spent ₱350 on food, ₱250 on decorations, and ₱180 on transportation. How much is left?"
      ],
      "options": [
       "₱400",
       "₱420",
       "₱440",
       "₱460"
      ],
      "answer": 1
     },
     {
      "lines": [
       "The budget is ₱900. They spent ₱250 on food, ₱180 on decorations, and ₱120 on transportation. How much is left?"
      ],
      "options": [
       "₱330",
       "₱350",
       "₱370",
       "₱390"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "There are 60 visitors. They will be guided in groups of 6. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "9 groups, 6 left",
       "10 groups, 0 left",
       "9 groups, 0 left",
       "10 groups, 6 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 72 visitors. They will be guided in groups of 8. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "8 groups, 8 left",
       "9 groups, 0 left",
       "8 groups, 0 left",
       "9 groups, 8 left"
      ],
      "answer": 1
     },
     {
      "lines": [
       "There are 50 visitors. They will be guided in groups of 5. How many complete groups can we form, and how many will be left for the last group?"
      ],
      "options": [
       "9 groups, 5 left",
       "10 groups, 0 left",
       "9 groups, 0 left",
       "10 groups, 5 left"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "We need 80 meters of string. Each roll has 10 meters, and we already have 4 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 100 meters of string. Each roll has 10 meters, and we already have 5 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "4",
       "5",
       "6",
       "7"
      ],
      "answer": 1
     },
     {
      "lines": [
       "We need 70 meters of string. Each roll has 10 meters, and we already have 3 rolls. How many more rolls do we still need?"
      ],
      "options": [
       "3",
       "4",
       "5",
       "6"
      ],
      "answer": 1
     }
    ],
    [
     {
      "lines": [
       "Area A collected ₱180, Area B collected ₱150, and Area C collected ₱120. They used ₱280. How much is left altogether?"
      ],
      "options": [
       "₱150",
       "₱170",
       "₱190",
       "₱210"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Area A collected ₱200, Area B collected ₱180, and Area C collected ₱150. They used ₱320. How much is left altogether?"
      ],
      "options": [
       "₱190",
       "₱210",
       "₱230",
       "₱250"
      ],
      "answer": 1
     },
     {
      "lines": [
       "Area A collected ₱160, Area B collected ₱140, and Area C collected ₱130. They used ₱250. How much is left altogether?"
      ],
      "options": [
       "₱160",
       "₱180",
       "₱200",
       "₱220"
      ],
      "answer": 1
     }
    ]
   ]
  }
 }
};
