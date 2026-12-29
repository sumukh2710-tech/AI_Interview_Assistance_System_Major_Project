const { connectDatabase } = require('../config/db');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const CodingProblem = require('../models/CodingProblem');
const PlatformSettings = require('../models/PlatformSettings');

// 36 Corporate Placement Aptitude Questions (TCS NQT, IBM, Wipro, Accenture, Infosys, Cognizant style)
const SEED_APTITUDE_QUESTIONS = [
  // ===== QUANTITATIVE APTITUDE (12) =====
  {
    category: 'Quantitative Aptitude',
    topic: 'Percentage & Ratio',
    difficulty: 'Beginner',
    questionText: 'What is 25% of 360?',
    options: ['72', '80', '90', '96'],
    correctAnswerIndex: 2,
    explanation: '25% equals 1/4, and 360 / 4 = 90.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Profit & Loss',
    difficulty: 'Beginner',
    questionText: 'A book bought for ₹400 is sold for ₹460. What is the profit percentage?',
    options: ['12%', '15%', '18%', '20%'],
    correctAnswerIndex: 1,
    explanation: 'Profit = 460 - 400 = 60. Profit% = (60 / 400) × 100 = 15%.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Number Systems',
    difficulty: 'Beginner',
    questionText: 'Which of the following numbers is divisible by both 3 and 4?',
    options: ['146', '156', '166', '174'],
    correctAnswerIndex: 1,
    explanation: 'A number divisible by both 3 and 4 is divisible by 12. 156 = 12 × 13.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Speed, Time & Distance (TCS)',
    difficulty: 'Beginner',
    questionText: 'A train running at 72 km/hr crosses a pole in 10 seconds. What is the length of the train?',
    options: ['150 m', '180 m', '200 m', '220 m'],
    correctAnswerIndex: 2,
    explanation: 'Speed = 72 × (5/18) = 20 m/s. Length = Speed × Time = 20 × 10 = 200 m.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Time & Work (Wipro)',
    difficulty: 'Intermediate',
    questionText: 'A can finish a job in 12 days and B can finish it in 18 days. How many days will they take working together?',
    options: ['6.5 days', '7.2 days', '8 days', '9 days'],
    correctAnswerIndex: 1,
    explanation: 'Combined rate = 1/12 + 1/18 = 5/36 job/day. Time = 36/5 = 7.2 days.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Probability (IBM)',
    difficulty: 'Intermediate',
    questionText: 'Two fair dice are rolled. What is the probability of getting a sum of 7?',
    options: ['1/12', '1/6', '1/9', '5/36'],
    correctAnswerIndex: 1,
    explanation: 'There are 6 favorable pairs out of 36 total outcomes: 6/36 = 1/6.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Percentage & Ratio (Accenture)',
    difficulty: 'Intermediate',
    questionText: 'The ratio of boys to girls in a class is 3:5. If there are 40 students, how many are girls?',
    options: ['15', '20', '25', '30'],
    correctAnswerIndex: 2,
    explanation: 'Total parts = 3 + 5 = 8. Girls = (5/8) × 40 = 25.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Problems on Ages (TCS)',
    difficulty: 'Intermediate',
    questionText: 'The present ages of A and B are in the ratio 4:5. After 5 years, the ratio becomes 5:6. What is A’s present age?',
    options: ['16 years', '20 years', '24 years', '25 years'],
    correctAnswerIndex: 1,
    explanation: '(4x + 5) / (5x + 5) = 5 / 6 → 24x + 30 = 25x + 25 → x = 5. So A’s age = 4 × 5 = 20 years.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Pipes & Cisterns (Infosys)',
    difficulty: 'Intermediate',
    questionText: 'Pipe A fills a tank in 6 hours and Pipe B empties it in 12 hours. If both are opened together, in how many hours will the tank fill?',
    options: ['8 hours', '10 hours', '12 hours', '18 hours'],
    correctAnswerIndex: 2,
    explanation: 'Net rate = 1/6 − 1/12 = 1/12 tank/hour. Time = 12 hours.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Compound Interest (TCS)',
    difficulty: 'Advanced',
    questionText: 'What is the compound interest on ₹10,000 at 10% per annum for 2 years compounded annually?',
    options: ['₹2,000', '₹2,100', '₹2,200', '₹2,250'],
    correctAnswerIndex: 1,
    explanation: 'Amount = 10000 × (1.1)² = ₹12,100. CI = 12100 − 10000 = ₹2,100.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Probability (IBM)',
    difficulty: 'Advanced',
    questionText: 'A bag has 4 red and 6 blue balls. If 2 balls are drawn without replacement, what is the probability both are red?',
    options: ['2/15', '4/25', '1/5', '6/45'],
    correctAnswerIndex: 0,
    explanation: 'P = (4/10) × (3/9) = 12/90 = 2/15.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Profit & Loss (Accenture)',
    difficulty: 'Advanced',
    questionText: 'Two successive discounts of 20% and 10% are equivalent to a single discount of:',
    options: ['25%', '28%', '30%', '32%'],
    correctAnswerIndex: 1,
    explanation: 'Net multiplier = 0.8 × 0.9 = 0.72, which equals a 28% discount.',
  },

  // ===== LOGICAL REASONING (12) =====
  {
    category: 'Logical Reasoning',
    topic: 'Number Sequences (TCS)',
    difficulty: 'Beginner',
    questionText: 'What is the next number in the sequence: 5, 11, 23, 47, 95, ...?',
    options: ['171', '191', '197', '213'],
    correctAnswerIndex: 1,
    explanation: 'Each term is (previous × 2) + 1. So 95 × 2 + 1 = 191.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Coding-Decoding (Wipro)',
    difficulty: 'Beginner',
    questionText: 'If CAT is coded as DBU, how is DOG coded in the same pattern?',
    options: ['EPH', 'EPI', 'FOH', 'DPH'],
    correctAnswerIndex: 0,
    explanation: 'Each letter shifts forward by +1: D→E, O→P, G→H.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Direction Sense (Accenture)',
    difficulty: 'Beginner',
    questionText: 'Riya walks 6 km North, then turns right and walks 8 km. How far is she from her starting point?',
    options: ['10 km', '12 km', '14 km', '7 km'],
    correctAnswerIndex: 0,
    explanation: 'By Pythagoras theorem: √(6² + 8²) = √(36 + 64) = 10 km.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Odd One Out (IBM)',
    difficulty: 'Beginner',
    questionText: 'Find the odd number out: 8, 27, 64, 100, 125',
    options: ['27', '64', '100', '125'],
    correctAnswerIndex: 2,
    explanation: '8, 27, 64, 125 are perfect cubes (2³, 3³, 4³, 5³), whereas 100 is not a cube.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Blood Relations (TCS)',
    difficulty: 'Intermediate',
    questionText: 'Pointing to a photograph, Rohan said, "He is the only son of my father’s father." How is the person in the photo related to Rohan?',
    options: ['Uncle', 'Brother', 'Father', 'Grandfather'],
    correctAnswerIndex: 2,
    explanation: 'Father’s father is Rohan’s grandfather; his only son is Rohan’s father.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Number Sequences (Wipro)',
    difficulty: 'Intermediate',
    questionText: 'Find the missing term: 2, 6, 12, 20, 30, ?',
    options: ['38', '40', '42', '44'],
    correctAnswerIndex: 2,
    explanation: 'Differences are +4, +6, +8, +10, so next difference is +12 → 42.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Coding-Decoding (IBM)',
    difficulty: 'Intermediate',
    questionText: 'If CLOUD is written as 3-12-15-21-4, how is DATA written?',
    options: ['4-1-20-1', '4-2-20-1', '3-1-19-1', '4-1-19-2'],
    correctAnswerIndex: 0,
    explanation: 'Each letter maps to its alphabetical position: D=4, A=1, T=20, A=1.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Seating Arrangement (Accenture)',
    difficulty: 'Intermediate',
    questionText: 'Five friends A, B, C, D, E sit in a row facing North. C is in the middle. A is to the immediate left of C, and B is at the extreme right. Who is at the extreme left if D is next to B?',
    options: ['A', 'E', 'C', 'D'],
    correctAnswerIndex: 1,
    explanation: 'Positions: _ A C D B → the only remaining person E sits at the extreme left.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Clocks & Calendars (TCS)',
    difficulty: 'Intermediate',
    questionText: 'If today is Monday, what day of the week will it be after 61 days?',
    options: ['Thursday', 'Friday', 'Saturday', 'Sunday'],
    correctAnswerIndex: 2,
    explanation: '61 mod 7 = 5 days. Monday + 5 days = Saturday.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Syllogisms (Infosys)',
    difficulty: 'Advanced',
    questionText: 'All engineers are problem solvers. Some problem solvers are designers. Which conclusion definitely follows?',
    options: [
      'All engineers are designers.',
      'Some designers are problem solvers.',
      'No designer is an engineer.',
      'All designers are engineers.',
    ],
    correctAnswerIndex: 1,
    explanation: 'From "Some problem solvers are designers," the converse "Some designers are problem solvers" strictly follows.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Data Sufficiency (IBM)',
    difficulty: 'Advanced',
    questionText: 'At 3:00 PM, what is the exact angle between the hour hand and the minute hand of a clock?',
    options: ['60°', '75°', '90°', '120°'],
    correctAnswerIndex: 2,
    explanation: 'At 3:00, the minute hand is at 12 (0°) and hour hand is at 3 (90°). Angle = 90°.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Permutations (TCS)',
    difficulty: 'Advanced',
    questionText: 'In how many distinct ways can the letters of the word "CODE" be arranged?',
    options: ['12', '16', '24', '32'],
    correctAnswerIndex: 2,
    explanation: '4 distinct letters → 4! = 4 × 3 × 2 × 1 = 24 ways.',
  },

  // ===== VERBAL ABILITY (12) =====
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary (Wipro)',
    difficulty: 'Beginner',
    questionText: 'Choose the synonym for "CONCISE":',
    options: ['Lengthy', 'Brief', 'Vague', 'Complex'],
    correctAnswerIndex: 1,
    explanation: '"Concise" means giving a lot of information clearly in a few words — synonymous with "Brief".',
  },
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary (TCS)',
    difficulty: 'Beginner',
    questionText: 'Choose the grammatically correct sentence:',
    options: [
      'She don’t like debugging legacy code.',
      'She doesn’t likes debugging legacy code.',
      'She doesn’t like debugging legacy code.',
      'She didn’t likes debugging legacy code.',
    ],
    correctAnswerIndex: 2,
    explanation: 'With third-person singular "She," use "doesn’t" followed by base verb "like".',
  },
  {
    category: 'Verbal Ability',
    topic: 'Prepositions (Accenture)',
    difficulty: 'Beginner',
    questionText: 'Fill in the blank: "The deployment is scheduled _____ Monday morning."',
    options: ['in', 'on', 'at', 'by'],
    correctAnswerIndex: 1,
    explanation: 'Use "on" before specific days and dates (e.g. on Monday morning).',
  },
  {
    category: 'Verbal Ability',
    topic: 'Antonyms (IBM)',
    difficulty: 'Beginner',
    questionText: 'Choose the antonym for "OPTIMISTIC":',
    options: ['Hopeful', 'Cheerful', 'Pessimistic', 'Confident'],
    correctAnswerIndex: 2,
    explanation: '"Optimistic" means expecting the best; its opposite is "Pessimistic".',
  },
  {
    category: 'Verbal Ability',
    topic: 'Reading Comprehension (TCS)',
    difficulty: 'Intermediate',
    questionText: 'Select the best word to fill the blank: "Automated testing helps developers _____ regressions early in the release cycle."',
    options: ['ignore', 'detect', 'delay', 'complicate'],
    correctAnswerIndex: 1,
    explanation: 'Automated tests are run specifically to detect regressions early.',
  },
  {
    category: 'Verbal Ability',
    topic: 'Subject-Verb Agreement (Accenture)',
    difficulty: 'Intermediate',
    questionText: 'Choose the correct verb: "Neither the manager nor the developers _____ aware of the downtime."',
    options: ['was', 'were', 'is', 'has been'],
    correctAnswerIndex: 1,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("developers" → plural "were").',
  },
  {
    category: 'Verbal Ability',
    topic: 'Idioms & Phrases (Wipro)',
    difficulty: 'Intermediate',
    questionText: 'What does the idiom "hit the nail on the head" mean?',
    options: [
      'Make a serious mistake',
      'Describe exactly what is causing a situation',
      'Avoid an argument',
      'Finish work late',
    ],
    correctAnswerIndex: 1,
    explanation: '"Hit the nail on the head" means to be exactly right about something.',
  },
  {
    category: 'Verbal Ability',
    topic: 'Sentence Correction (Infosys)',
    difficulty: 'Intermediate',
    questionText: 'Choose the correct replacement: "He is senior than me by two years."',
    options: ['senior to me', 'senior from me', 'more senior than me', 'senior with me'],
    correctAnswerIndex: 0,
    explanation: 'Comparative adjectives like senior, junior, superior, and inferior take "to", not "than".',
  },
  {
    category: 'Verbal Ability',
    topic: 'Analogies (IBM)',
    difficulty: 'Intermediate',
    questionText: 'BUG : DEBUGGER :: ILLNESS : ?',
    options: ['Hospital', 'Doctor', 'Symptom', 'Fever'],
    correctAnswerIndex: 1,
    explanation: 'A debugger fixes a bug; similarly, a doctor treats an illness.',
  },
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary (TCS)',
    difficulty: 'Advanced',
    questionText: 'Choose the antonym for "PRAGMATIC":',
    options: ['Practical', 'Realistic', 'Idealistic', 'Sensible'],
    correctAnswerIndex: 2,
    explanation: '"Pragmatic" means realistic/practical; its opposite is "Idealistic".',
  },
  {
    category: 'Verbal Ability',
    topic: 'One-Word Substitution (Accenture)',
    difficulty: 'Advanced',
    questionText: 'A person who speaks two languages fluently is called:',
    options: ['Monolingual', 'Bilingual', 'Polyglot', 'Eloquent'],
    correctAnswerIndex: 1,
    explanation: '"Bilingual" means fluent in two languages ("polyglot" means many languages).',
  },
  {
    category: 'Verbal Ability',
    topic: 'Error Spotting (Wipro)',
    difficulty: 'Advanced',
    questionText: 'Identify the error: "Each of the candidates / have submitted / their updated resume / on time."',
    options: ['Each of the candidates', 'have submitted', 'their updated resume', 'No error'],
    correctAnswerIndex: 1,
    explanation: '"Each" is singular, so it requires "has submitted" instead of "have submitted".',
  },
];

// 12 Core Corporate Placement Coding Problems (IBM, Wipro, Accenture, TCS NQT, Infosys)
// Blank starter templates ONLY — candidates write their own solutions!
const SEED_CODING_PROBLEMS = [
  {
    problemCode: 'CIA-001',
    title: '1. Two Sum (IBM / Accenture)',
    description:
      'Given an array of integers nums and an integer target, print the two 0-based indices separated by a space such that their values add up to target. Input line 1: space-separated integers. Input line 2: target integer.',
    difficulty: 'Beginner',
    topic: 'Hash Maps',
    inputFormat: 'Line 1: space-separated integers\nLine 2: target integer',
    outputFormat: 'Two space-separated indices (i j)',
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Exactly one valid solution exists'],
    functionSignature: 'twoSum(nums, target) -> [i, j]',
    starterCode: {
      python: `import sys\n\ndata = sys.stdin.read().strip().split('\\n')\nnums = list(map(int, data[0].split()))\ntarget = int(data[1])\n\n# Write your solution here and print the two indices separated by a space\n`,
      javascript: `const fs = require('fs');\nconst lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\nconst nums = lines[0].trim().split(/\\s+/).map(Number);\nconst target = Number(lines[1]);\n\n// Write your solution here and console.log the two indices separated by a space\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] parts = sc.nextLine().trim().split("\\\\s+");\n    int target = Integer.parseInt(sc.nextLine().trim());\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read space-separated array and target\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string line; getline(cin, line);\n  istringstream iss(line);\n  vector<int> nums; int x;\n  while (iss >> x) nums.push_back(x);\n  int target; cin >> target;\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '2 7 11 15\n9', expectedOutput: '0 1', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: '3 2 4\n6', expectedOutput: '1 2', explanation: 'nums[1] + nums[2] = 2 + 4 = 6.' },
    ],
    hiddenTestCases: [
      { input: '3 3\n6', expectedOutput: '0 1', isHidden: true },
      { input: '1 5 3 7 9\n12', expectedOutput: '1 3', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) time using a hash map',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-002',
    title: '2. Longest Substring Without Repeating Characters (IBM / TCS)',
    description:
      'Given a string s, print the length of the longest substring without repeating characters.',
    difficulty: 'Intermediate',
    topic: 'Strings',
    inputFormat: 'A single line containing string s',
    outputFormat: 'A single integer representing the maximum length',
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces'],
    functionSignature: 'lengthOfLongestSubstring(s: str) -> int',
    starterCode: {
      python: `import sys\n\ns = sys.stdin.read().rstrip('\\n')\n\n# Write your solution here and print the maximum length\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');\n\n// Write your solution here and console.log the maximum length\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.hasNextLine() ? sc.nextLine() : "";\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n  char s[50005];\n  if (!fgets(s, sizeof(s), stdin)) return 0;\n\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s; getline(cin, s);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: 'abcabcbb', expectedOutput: '3', explanation: 'The answer is "abc", with length 3.' },
      { input: 'bbbbb', expectedOutput: '1', explanation: 'The answer is "b", with length 1.' },
    ],
    hiddenTestCases: [
      { input: 'pwwkew', expectedOutput: '3', isHidden: true },
      { input: 'abcdef', expectedOutput: '6', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) sliding window with hash map',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-003',
    title: '3. Valid Parentheses (Wipro / Accenture)',
    description:
      'Given a string containing just the characters (, ), {, }, [ and ], print true if the input string is valid and false otherwise.',
    difficulty: 'Beginner',
    topic: 'Stacks',
    inputFormat: 'A single bracket string',
    outputFormat: 'true or false',
    constraints: ['1 <= s.length <= 10^4'],
    functionSignature: 'isValid(s: str) -> bool',
    starterCode: {
      python: `import sys\n\ns = sys.stdin.read().strip()\n\n# Write your solution here and print 'true' or 'false'\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here and console.log 'true' or 'false'\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine().trim();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n  char s[10005];\n  if (scanf("%10000s", s) != 1) return 0;\n\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s; cin >> s;\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '()[]{}', expectedOutput: 'true', explanation: 'All brackets close in the right order.' },
      { input: '(]', expectedOutput: 'false', explanation: 'Mismatched bracket pair.' },
    ],
    hiddenTestCases: [
      { input: '({[]})', expectedOutput: 'true', isHidden: true },
      { input: '([)]', expectedOutput: 'false', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) stack-based matching',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-004',
    title: '4. Maximum Subarray Sum – Kadane’s Algorithm (TCS / IBM)',
    description:
      'Given a line of space-separated integers, find the contiguous subarray with the largest sum and print that sum.',
    difficulty: 'Advanced',
    topic: 'Algorithms',
    inputFormat: 'Single line of space-separated integers',
    outputFormat: 'Single integer (maximum subarray sum)',
    constraints: ['1 <= n <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    functionSignature: 'maxSubArray(nums) -> int',
    starterCode: {
      python: `import sys\n\nnums = list(map(int, sys.stdin.read().strip().split()))\n\n# Write your solution here and print the maximum subarray sum\n`,
      javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] p = sc.nextLine().trim().split("\\\\s+");\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read space-separated integers and print the maximum subarray sum\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  vector<long long> nums;\n  long long x;\n  while (cin >> x) nums.push_back(x);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', explanation: 'Subarray [4, -1, 2, 1] has sum 6.' },
      { input: '1', expectedOutput: '1', explanation: 'Single element array.' },
    ],
    hiddenTestCases: [
      { input: '5 4 -1 7 8', expectedOutput: '23', isHidden: true },
      { input: '-5 -2 -9', expectedOutput: '-2', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) Kadane dynamic programming',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-005',
    title: '5. Move All Zeros to End (TCS NQT)',
    description:
      'Given a line of space-separated integers, move all 0s to the end of the array while maintaining the relative order of the non-zero elements. Print the resulting array space-separated.',
    difficulty: 'Beginner',
    topic: 'Arrays',
    inputFormat: 'Single line of space-separated integers',
    outputFormat: 'Space-separated integers with zeros moved to end',
    constraints: ['1 <= n <= 10^4'],
    functionSignature: 'moveZeroes(nums) -> nums',
    starterCode: {
      python: `import sys\n\nnums = list(map(int, sys.stdin.read().strip().split()))\n\n# Write your solution here and print the updated array space-separated\n`,
      javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] p = sc.nextLine().trim().split("\\\\s+");\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read integers and print with all zeros moved to end\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  vector<int> nums; int x;\n  while (cin >> x) nums.push_back(x);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '0 1 0 3 12', expectedOutput: '1 3 12 0 0', explanation: 'Non-zero order preserved, zeros shifted right.' },
      { input: '4 0 5 0 0 2', expectedOutput: '4 5 2 0 0 0', explanation: 'All 0s moved to the end.' },
    ],
    hiddenTestCases: [
      { input: '0 0 0 1', expectedOutput: '1 0 0 0', isHidden: true },
      { input: '1 2 3', expectedOutput: '1 2 3', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) two-pointer in-place rearrangement',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-006',
    title: '6. Reverse Words in a String (TCS / IBM)',
    description:
      'Given a sentence, reverse the order of words and print them separated by a single space (trimming extra spaces).',
    difficulty: 'Beginner',
    topic: 'Strings',
    inputFormat: 'A single line containing words separated by spaces',
    outputFormat: 'Reversed words separated by a single space',
    constraints: ['1 <= sentence.length <= 10^4'],
    functionSignature: 'reverseWords(s: str) -> str',
    starterCode: {
      python: `import sys\n\ns = sys.stdin.read().strip()\n\n# Write your solution here and print the reversed words\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine().trim();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read a sentence and print words in reverse order\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s; getline(cin, s);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: 'the sky is blue', expectedOutput: 'blue is sky the', explanation: 'Word order reversed.' },
      { input: '  hello   world  ', expectedOutput: 'world hello', explanation: 'Extra spaces trimmed.' },
    ],
    hiddenTestCases: [
      { input: 'interview prep platform', expectedOutput: 'platform prep interview', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) split, filter, and reverse',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-007',
    title: '7. Palindrome Check – Ignore Case & Symbols (Wipro)',
    description:
      'Given a string, determine if it is a palindrome after converting all letters to lowercase and removing non-alphanumeric characters. Print true or false.',
    difficulty: 'Beginner',
    topic: 'Strings',
    inputFormat: 'A single line string',
    outputFormat: 'true or false',
    constraints: ['1 <= s.length <= 10^4'],
    functionSignature: 'isPalindrome(s: str) -> bool',
    starterCode: {
      python: `import sys\n\ns = sys.stdin.read().strip()\n\n# Write your solution here and print 'true' or 'false'\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s; getline(cin, s);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: 'A man, a plan, a canal: Panama', expectedOutput: 'true', explanation: 'Cleaned string is "amanaplanacanalpanama".' },
      { input: 'race a car', expectedOutput: 'false', explanation: 'Cleaned string is "raceacar".' },
    ],
    hiddenTestCases: [
      { input: 'Madam', expectedOutput: 'true', isHidden: true },
      { input: 'hello', expectedOutput: 'false', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) two-pointer palindrome validation',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-008',
    title: '8. Find Missing Number from 0 to N (Accenture)',
    description:
      'Given n distinct integers taken from the range 0, 1, 2, ..., n separated by spaces, print the single missing number.',
    difficulty: 'Beginner',
    topic: 'Arrays',
    inputFormat: 'Single line of n space-separated distinct integers',
    outputFormat: 'Single integer (missing number)',
    constraints: ['1 <= n <= 10^5'],
    functionSignature: 'missingNumber(nums) -> int',
    starterCode: {
      python: `import sys\n\nnums = list(map(int, sys.stdin.read().strip().split()))\n\n# Write your solution here and print the missing number\n`,
      javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] p = sc.nextLine().trim().split("\\\\s+");\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  vector<int> nums; int x;\n  while (cin >> x) nums.push_back(x);\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '3 0 1', expectedOutput: '2', explanation: 'Range is 0..3; 2 is missing.' },
      { input: '0 1', expectedOutput: '2', explanation: 'Range is 0..2; 2 is missing.' },
    ],
    hiddenTestCases: [
      { input: '9 6 4 2 3 5 7 0 1', expectedOutput: '8', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) time, O(1) space using sum formula or XOR',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-009',
    title: '9. Valid Anagram (IBM / Infosys)',
    description:
      'Given two strings on separate lines, print true if the second string is an anagram of the first, and false otherwise (case-sensitive).',
    difficulty: 'Intermediate',
    topic: 'Hash Maps',
    inputFormat: 'Line 1: string s\nLine 2: string t',
    outputFormat: 'true or false',
    constraints: ['1 <= s.length, t.length <= 5 * 10^4'],
    functionSignature: 'isAnagram(s, t) -> bool',
    starterCode: {
      python: `import sys\n\nlines = sys.stdin.read().strip().split('\\n')\ns, t = lines[0].strip(), lines[1].strip()\n\n# Write your solution here and print 'true' or 'false'\n`,
      javascript: `const fs = require('fs');\nconst [s, t] = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine().trim();\n    String t = sc.nextLine().trim();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s, t; cin >> s >> t;\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: 'anagram\nnagaram', expectedOutput: 'true', explanation: 'Both contain identical character frequencies.' },
      { input: 'rat\ncar', expectedOutput: 'false', explanation: 'Different characters.' },
    ],
    hiddenTestCases: [
      { input: 'listen\nsilent', expectedOutput: 'true', isHidden: true },
      { input: 'aacc\nccac', expectedOutput: 'false', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) frequency counting with hash map',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-010',
    title: '10. Binary Search in Sorted Array (TCS / Wipro)',
    description:
      'Given a sorted array of integers on line 1 and a target integer on line 2, print the 0-based index of target if found, otherwise print -1.',
    difficulty: 'Intermediate',
    topic: 'Searching',
    inputFormat: 'Line 1: sorted space-separated integers\nLine 2: target integer',
    outputFormat: '0-based index or -1',
    constraints: ['1 <= n <= 10^5', 'Array is strictly ascending'],
    functionSignature: 'binarySearch(nums, target) -> int',
    starterCode: {
      python: `import sys\n\nlines = sys.stdin.read().strip().split('\\n')\nnums = list(map(int, lines[0].split()))\ntarget = int(lines[1])\n\n# Write your O(log n) binary search here\n`,
      javascript: `const fs = require('fs');\nconst lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\nconst nums = lines[0].trim().split(/\\s+/).map(Number);\nconst target = Number(lines[1]);\n\n// Write your O(log n) binary search here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] parts = sc.nextLine().trim().split("\\\\s+");\n    int target = Integer.parseInt(sc.nextLine().trim());\n\n    // Write your O(log n) binary search here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Write your O(log n) binary search here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string line; getline(cin, line);\n  istringstream iss(line);\n  vector<int> nums; int x;\n  while (iss >> x) nums.push_back(x);\n  int target; cin >> target;\n\n  // Write your O(log n) binary search here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '-1 0 3 5 9 12\n9', expectedOutput: '4', explanation: '9 is located at index 4.' },
      { input: '-1 0 3 5 9 12\n2', expectedOutput: '-1', explanation: '2 is not in the array.' },
    ],
    hiddenTestCases: [
      { input: '1 2 3 4 5 6 7\n1', expectedOutput: '0', isHidden: true },
      { input: '10 20 30 40 50\n50', expectedOutput: '4', isHidden: true },
    ],
    expectedCharacteristics: 'O(log n) binary search',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-011',
    title: '11. First Non-Repeating Character (Accenture / Cognizant)',
    description:
      'Given a string s, find the first character that does not repeat anywhere in the string and print its 0-based index. If no such character exists, print -1.',
    difficulty: 'Intermediate',
    topic: 'Hash Maps',
    inputFormat: 'Single line string s',
    outputFormat: '0-based index or -1',
    constraints: ['1 <= s.length <= 10^5'],
    functionSignature: 'firstUniqChar(s: str) -> int',
    starterCode: {
      python: `import sys\n\ns = sys.stdin.read().strip()\n\n# Write your solution here and print the index or -1\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine().trim();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s; cin >> s;\n\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: 'leetcode', expectedOutput: '0', explanation: '"l" is the first unique character.' },
      { input: 'aabb', expectedOutput: '-1', explanation: 'No non-repeating character.' },
    ],
    hiddenTestCases: [
      { input: 'loveleetcode', expectedOutput: '2', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) two-pass frequency map',
    scoreAllocation: 100,
  },
  {
    problemCode: 'CIA-012',
    title: '12. N-th Fibonacci Number (Wipro / Cognizant)',
    description:
      'Given a non-negative integer n, print the n-th Fibonacci number where F(0) = 0, F(1) = 1, and F(n) = F(n-1) + F(n-2).',
    difficulty: 'Beginner',
    topic: 'Recursion',
    inputFormat: 'A single integer n',
    outputFormat: 'Single integer F(n)',
    constraints: ['0 <= n <= 50'],
    functionSignature: 'fib(n: int) -> int',
    starterCode: {
      python: `import sys\n\nn = int(sys.stdin.read().strip())\n\n# Write your solution here and print F(n)\n`,
      javascript: `const fs = require('fs');\nconst n = Number(fs.readFileSync(0, 'utf8').trim());\n\n// Write your solution here\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int n = sc.nextInt();\n\n    // Write your solution here\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  int n; scanf("%d", &n);\n  // Write your solution here\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  int n; cin >> n;\n  // Write your solution here\n  return 0;\n}\n`,
    },
    sampleTestCases: [
      { input: '6', expectedOutput: '8', explanation: 'Sequence: 0, 1, 1, 2, 3, 5, 8.' },
      { input: '10', expectedOutput: '55', explanation: 'F(10) = 55.' },
    ],
    hiddenTestCases: [
      { input: '0', expectedOutput: '0', isHidden: true },
      { input: '15', expectedOutput: '610', isHidden: true },
    ],
    expectedCharacteristics: 'O(n) iterative dynamic programming (avoid exponential recursion)',
    scoreAllocation: 100,
  },
];

async function runSeed() {
  const conn = await connectDatabase();
  if (!conn) {
    console.error('Cannot seed without MONGODB_URI configured in backend/.env.');
    process.exit(1);
  }

  for (const q of SEED_APTITUDE_QUESTIONS) {
    await AptitudeQuestion.updateOne(
      { questionText: q.questionText },
      { $set: q },
      { upsert: true }
    );
  }
  console.log(`[Seed] Upserted ${SEED_APTITUDE_QUESTIONS.length} aptitude questions.`);

  for (const p of SEED_CODING_PROBLEMS) {
    await CodingProblem.updateOne(
      { problemCode: p.problemCode },
      { $set: p },
      { upsert: true }
    );
  }
  console.log(`[Seed] Upserted ${SEED_CODING_PROBLEMS.length} coding problems.`);

  await PlatformSettings.updateOne(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true }
  );
  console.log('[Seed] Global platform settings ensured.');

  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
