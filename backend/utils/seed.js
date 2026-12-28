const { connectDatabase } = require('../config/db');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const CodingProblem = require('../models/CodingProblem');
const PlatformSettings = require('../models/PlatformSettings');

const SEED_APTITUDE_QUESTIONS = [
  // Quantitative Aptitude - Beginner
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
  // Quantitative Aptitude - Intermediate
  {
    category: 'Quantitative Aptitude',
    topic: 'Time & Work',
    difficulty: 'Intermediate',
    questionText: 'A can finish a job in 12 days and B can finish it in 18 days. How many days will they take working together?',
    options: ['6.5 days', '7.2 days', '8 days', '9 days'],
    correctAnswerIndex: 1,
    explanation: 'Combined rate = 1/12 + 1/18 = 5/36 job/day. Time = 36/5 = 7.2 days.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Probability',
    difficulty: 'Intermediate',
    questionText: 'Two fair dice are rolled. What is the probability of getting a sum of 7?',
    options: ['1/12', '1/6', '1/9', '5/36'],
    correctAnswerIndex: 1,
    explanation: 'There are 6 favorable pairs out of 36 total outcomes: 6/36 = 1/6.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Percentage & Ratio',
    difficulty: 'Intermediate',
    questionText: 'The ratio of boys to girls in a class is 3:5. If there are 40 students, how many are girls?',
    options: ['15', '20', '25', '30'],
    correctAnswerIndex: 2,
    explanation: 'Total parts = 3 + 5 = 8. Girls = (5/8) × 40 = 25.',
  },
  // Quantitative Aptitude - Advanced
  {
    category: 'Quantitative Aptitude',
    topic: 'Probability',
    difficulty: 'Advanced',
    questionText: 'A bag has 4 red and 6 blue balls. If 2 balls are drawn without replacement, what is the probability both are red?',
    options: ['2/15', '4/25', '1/5', '6/45'],
    correctAnswerIndex: 0,
    explanation: 'P = (4/10) × (3/9) = 12/90 = 2/15.',
  },
  {
    category: 'Quantitative Aptitude',
    topic: 'Profit & Loss',
    difficulty: 'Advanced',
    questionText: 'Two successive discounts of 20% and 10% are equivalent to a single discount of:',
    options: ['25%', '28%', '30%', '32%'],
    correctAnswerIndex: 1,
    explanation: 'Net multiplier = 0.8 × 0.9 = 0.72, which equals a 28% discount.',
  },

  // Logical Reasoning - Beginner
  {
    category: 'Logical Reasoning',
    topic: 'Number Sequences',
    difficulty: 'Beginner',
    questionText: 'What is the next number in the sequence: 5, 11, 23, 47, 95, ...?',
    options: ['171', '191', '197', '213'],
    correctAnswerIndex: 1,
    explanation: 'Each term is (previous × 2) + 1. So 95 × 2 + 1 = 191.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Coding-Decoding',
    difficulty: 'Beginner',
    questionText: 'If CAT is coded as DBU, how is DOG coded in the same pattern?',
    options: ['EPH', 'EPI', 'FOH', 'DPH'],
    correctAnswerIndex: 0,
    explanation: 'Each letter shifts forward by +1: D→E, O→P, G→H.',
  },
  // Logical Reasoning - Intermediate
  {
    category: 'Logical Reasoning',
    topic: 'Blood Relations',
    difficulty: 'Intermediate',
    questionText: 'Pointing to a photograph, Rohan said, "He is the only son of my father’s father." How is the person in the photo related to Rohan?',
    options: ['Uncle', 'Brother', 'Father', 'Grandfather'],
    correctAnswerIndex: 2,
    explanation: 'Father’s father is Rohan’s grandfather; his only son is Rohan’s father.',
  },
  {
    category: 'Logical Reasoning',
    topic: 'Number Sequences',
    difficulty: 'Intermediate',
    questionText: 'Find the missing term: 2, 6, 12, 20, 30, ?',
    options: ['38', '40', '42', '44'],
    correctAnswerIndex: 2,
    explanation: 'Differences are +4, +6, +8, +10, so next difference is +12 → 42.',
  },
  // Logical Reasoning - Advanced
  {
    category: 'Logical Reasoning',
    topic: 'Syllogisms',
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

  // Verbal Ability - Beginner
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary',
    difficulty: 'Beginner',
    questionText: 'Choose the synonym for "CONCISE":',
    options: ['Lengthy', 'Brief', 'Vague', 'Complex'],
    correctAnswerIndex: 1,
    explanation: '"Concise" means giving a lot of information clearly in a few words — synonymous with "Brief".',
  },
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary',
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
  // Verbal Ability - Intermediate
  {
    category: 'Verbal Ability',
    topic: 'Reading Comprehension',
    difficulty: 'Intermediate',
    questionText: 'Select the best word to fill the blank: "Automated testing helps developers _____ regressions early in the release cycle."',
    options: ['ignore', 'detect', 'delay', 'complicate'],
    correctAnswerIndex: 1,
    explanation: 'Automated tests are run specifically to detect regressions early.',
  },
  // Verbal Ability - Advanced
  {
    category: 'Verbal Ability',
    topic: 'Grammar & Vocabulary',
    difficulty: 'Advanced',
    questionText: 'Choose the antonym for "PRAGMATIC":',
    options: ['Practical', 'Realistic', 'Idealistic', 'Sensible'],
    correctAnswerIndex: 2,
    explanation: '"Pragmatic" means realistic/practical; its opposite is "Idealistic".',
  },
];

const SEED_CODING_PROBLEMS = [
  {
    problemCode: 'CIA-001',
    title: '1. Two Sum (Return Indices)',
    description:
      'Given an array of integers nums and an integer target, print the two 0-based indices separated by a space such that their values add up to target. Input line 1: space-separated integers. Input line 2: target integer.',
    difficulty: 'Beginner',
    topic: 'Hash Maps',
    inputFormat: 'Line 1: space-separated integers\nLine 2: target integer',
    outputFormat: 'Two space-separated indices (i j)',
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Exactly one valid solution exists'],
    functionSignature: 'twoSum(nums, target) -> [i, j]',
    starterCode: {
      python: `import sys\n\n# Read input\ndata = sys.stdin.read().strip().split('\\n')\nnums = list(map(int, data[0].split()))\ntarget = int(data[1])\n\n# Write your solution here and print the two indices separated by a space\n`,
      javascript: `const fs = require('fs');\nconst lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\nconst nums = lines[0].trim().split(/\\s+/).map(Number);\nconst target = Number(lines[1]);\n\n// Write your solution here and console.log the two indices separated by a space\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] parts = sc.nextLine().trim().split("\\\\s+");\n    int target = Integer.parseInt(sc.nextLine().trim());\n\n    // Write your solution here and print the two indices separated by a space\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read space-separated array and target\n  // Write your solution here and print the two indices separated by a space\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string line;\n  getline(cin, line);\n  istringstream iss(line);\n  vector<int> nums; int x;\n  while (iss >> x) nums.push_back(x);\n  int target; cin >> target;\n\n  // Write your solution here and print the two indices separated by a space\n  return 0;\n}\n`,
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
    title: '2. Longest Substring Without Repeating Characters',
    description:
      'Given a string s, print the length of the longest substring without repeating characters.',
    difficulty: 'Intermediate',
    topic: 'Strings',
    inputFormat: 'A single line containing string s',
    outputFormat: 'A single integer representing the maximum length',
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces'],
    functionSignature: 'lengthOfLongestSubstring(s: str) -> int',
    starterCode: {
      python: `import sys\n\n# Read input string\ns = sys.stdin.read().rstrip('\\n')\n\n# Write your solution here and print the maximum length\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');\n\n// Write your solution here and console.log the maximum length\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.hasNextLine() ? sc.nextLine() : "";\n\n    // Write your solution here and print the maximum length\n  }\n}\n`,
      c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n  char s[50005];\n  if (!fgets(s, sizeof(s), stdin)) return 0;\n\n  // Write your solution here and print the maximum length\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s;\n  getline(cin, s);\n\n  // Write your solution here and print the maximum length\n  return 0;\n}\n`,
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
    title: '3. Valid Parentheses',
    description:
      'Given a string containing just the characters (, ), {, }, [ and ], print true if the input string is valid and false otherwise.',
    difficulty: 'Beginner',
    topic: 'Stacks',
    inputFormat: 'A single bracket string',
    outputFormat: 'true or false',
    constraints: ['1 <= s.length <= 10^4'],
    functionSignature: 'isValid(s: str) -> bool',
    starterCode: {
      python: `import sys\n\n# Read bracket string\ns = sys.stdin.read().strip()\n\n# Write your solution here and print 'true' or 'false'\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here and console.log 'true' or 'false'\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String s = sc.nextLine().trim();\n\n    // Write your solution here and print 'true' or 'false'\n  }\n}\n`,
      c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n  char s[10005];\n  if (scanf("%10000s", s) != 1) return 0;\n\n  // Write your solution here and print "true" or "false"\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  string s;\n  cin >> s;\n\n  // Write your solution here and print "true" or "false"\n  return 0;\n}\n`,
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
    title: '4. Maximum Subarray Sum (Kadane’s Algorithm)',
    description:
      'Given a line of space-separated integers, find the contiguous subarray with the largest sum and print that sum.',
    difficulty: 'Advanced',
    topic: 'Algorithms',
    inputFormat: 'Single line of space-separated integers',
    outputFormat: 'Single integer (maximum subarray sum)',
    constraints: ['1 <= n <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    functionSignature: 'maxSubArray(nums) -> int',
    starterCode: {
      python: `import sys\n\n# Read space-separated integers\nnums = list(map(int, sys.stdin.read().strip().split()))\n\n# Write your solution here and print the maximum subarray sum\n`,
      javascript: `const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n\n// Write your solution here and console.log the maximum subarray sum\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] p = sc.nextLine().trim().split("\\\\s+");\n\n    // Write your solution here and print the maximum subarray sum\n  }\n}\n`,
      c: `#include <stdio.h>\n\nint main() {\n  // Read space-separated integers and print the maximum subarray sum\n  return 0;\n}\n`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  vector<long long> nums;\n  long long x;\n  while (cin >> x) nums.push_back(x);\n\n  // Write your solution here and print the maximum subarray sum\n  return 0;\n}\n`,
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
      { $setOnInsert: q },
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
