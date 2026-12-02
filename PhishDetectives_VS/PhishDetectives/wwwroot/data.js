/* Phish Detectives data. Shared by the website (app.js) and the Word document builder. */
var CASE = {
  title: "Phish Detectives: The Tuesday Morning Hack",
  company: "BrightPath Logistics",
  realDomain: "brightpath-logistics.com",
  scenario:
    "Sara works at BrightPath Logistics, a made-up company. On Tuesday at 08:55 she received an email from \"IT Support\". " +
    "By 09:30 her colleagues were getting strange messages from her account, and Finance had been asked to pay an urgent invoice. " +
    "You are the detective team. Use the evidence to find out what happened. All names, companies and addresses in this case are invented.",

  evidence: [
    {
      id: "e1", tab: "1. The email", title: "Evidence 1: The email Sara received", subtitle: "Tuesday, 08:55",
      type: "email",
      from: "BrightPath IT Support <helpdesk@brightpath-logistics-support.com>",
      subject: "URGENT: Mailbox full, action required within 1 hour",
      body: [
        "Dear Employee,",
        "Your mailbox is 98% full. Kindly verify you account now or it will be suspended in 1 hour and you will lose all your emails.",
        "[ Verify My Account ]",
        "Thank you,",
        "IT Support Team"
      ]
    },
    {
      id: "e2", tab: "2. Web addresses", title: "Evidence 2: Three web addresses found on Sara's computer",
      subtitle: "Only one leads to the real BrightPath website. (Nobody clicks these. They are just text.)",
      type: "links",
      items: [
        ["A", "https://brightpath-logistics.com/mail"],
        ["B", "https://brightpath-logistics.com.verify-account.net/mail"],
        ["C", "https://brightpath-logistlcs.com/mail"]
      ]
    },
    {
      id: "e3", tab: "3. Activity list", title: "Evidence 3: Sara's mailbox activity list", subtitle: "Monday and Tuesday",
      type: "log",
      head: ["Time", "Location", "Device", "What happened"],
      rows: [
        ["Mon 18:10", "Dubai, UAE", "Sara's work laptop", "Signed in"],
        ["Tue 08:58", "Dubai, UAE", "Sara's work laptop", "Signed in"],
        ["Tue 09:12", "Oslo, Norway", "Unknown device", "Signed in"],
        ["Tue 09:14", "Oslo, Norway", "Unknown device", "Setting changed: all new emails are copied to an outside address"],
        ["Tue 09:21", "Oslo, Norway", "Unknown device", "14 emails sent to colleagues"]
      ]
    },
    {
      id: "e4", tab: "4. Payment email", title: "Evidence 4: An email sent from Sara's account to Rami in Finance", subtitle: "Tuesday, 09:21",
      type: "email",
      from: "Sara <sara@brightpath-logistics.com>",
      subject: "Urgent payment",
      body: [
        "Hi Rami, please pay the attached invoice today. Our supplier changed bank accounts, and the new details are in the attachment. I am in a meeting and cannot talk, so please do it quickly and don't call me.",
        "Thanks, Sara"
      ]
    },
    {
      id: "e5", tab: "5. Sara's statement", title: "Evidence 5: Sara's statement to the investigators", subtitle: "Tuesday, 10:15",
      type: "statement",
      text:
        "\"I got an email from IT about my mailbox, so I clicked the button. The address looked a bit different, but I was in a hurry and didn't check. " +
        "The page looked like our login page, so I typed my password. Nothing happened, so I closed it. " +
        "I use the same password for my email and my shopping account. I don't use the code on my phone for logging in because it's annoying.\""
    }
  ],

  /* Part types: radio = one correct option (points). check = choose `pick` options,
     scored `per` points for each correct one, or `points` all-or-nothing when mode is "all". */
  questions: [
    {
      id: "q1", title: "The sender", evidence: "e1",
      hint: "Compare the part after the @ sign with the real company address.",
      parts: [
        {
          id: "q1a", type: "radio", points: 10, keepOrder: false,
          text: "Does the sender's address match the real company address (brightpath-logistics.com)?",
          options: [
            { t: "Yes, it matches", ok: false },
            { t: "No. It uses brightpath-logistics-support.com, which is a different address", ok: true },
            { t: "I can't tell from the email", ok: false }
          ],
          explain: "The email comes from brightpath-logistics-support.com. The real company address is brightpath-logistics.com. Attackers register lookalike addresses on purpose."
        }
      ]
    },
    {
      id: "q2", title: "Warning signs", evidence: "e1",
      hint: "Look at the tone, the deadline, the greeting, the spelling and what the email wants you to do.",
      parts: [
        {
          id: "q2a", type: "check", pick: 3, per: 5,
          text: "Choose the THREE strongest warning signs in the email.",
          options: [
            { t: "The sender address is a lookalike, not the real one", ok: true },
            { t: "It pressures you: \"within 1 hour\"", ok: true },
            { t: "It threatens a loss: suspension and lost emails", ok: true },
            { t: "The greeting is generic: \"Dear Employee\"", ok: true },
            { t: "A spelling mistake: \"verify you account\"", ok: true },
            { t: "It asks you to log in through a button in an email", ok: true },
            { t: "It has a signature at the bottom", ok: false },
            { t: "It was sent on a Tuesday", ok: false },
            { t: "It mentions the mailbox", ok: false }
          ],
          explain: "Six of these are real warning signs (any three earn full points). A signature, the day of the week and a mention of the mailbox are normal and prove nothing."
        }
      ]
    },
    {
      id: "q3", title: "Real or fake address?", evidence: "e2",
      hint: "Read each address from the left only until the first single slash. That part shows who really owns it.",
      parts: [
        {
          id: "q3a", type: "radio", points: 5, keepOrder: true,
          text: "Which address is the real BrightPath website?",
          options: [
            { t: "Address A", ok: true },
            { t: "Address B", ok: false },
            { t: "Address C", ok: false }
          ],
          explain: "Address A ends with brightpath-logistics.com right before the first single slash."
        },
        {
          id: "q3b", type: "radio", points: 5, keepOrder: false,
          text: "Why is Address B fake?",
          options: [
            { t: "The real owner is the part just before the first single \"/\", which is verify-account.net. The company name is only a decoy at the front", ok: true },
            { t: "It is missing the padlock symbol", ok: false },
            { t: "It is too long to be real", ok: false }
          ],
          explain: "In Address B the owner is verify-account.net. \"brightpath-logistics.com\" is just a decoy placed in front of it."
        },
        {
          id: "q3c", type: "radio", points: 5, keepOrder: false,
          text: "Why is Address C fake?",
          options: [
            { t: "The company name is misspelled: \"logistlcs\" has an \"l\" where the \"i\" should be", ok: true },
            { t: "It ends in .com", ok: false },
            { t: "It contains the word \"mail\"", ok: false }
          ],
          explain: "Address C swaps one letter: logistlcs instead of logistics. Look closely at every letter."
        }
      ]
    },
    {
      id: "q4", title: "The activity list", evidence: "e3",
      hint: "Compare the 08:58 line with the 09:12 line. Where was Sara, and where was \"Sara\" 14 minutes later?",
      parts: [
        {
          id: "q4a", type: "radio", points: 5, keepOrder: true,
          text: "At what time did the attacker first get into the mailbox?",
          options: [
            { t: "08:58", ok: false },
            { t: "09:12", ok: true },
            { t: "09:14", ok: false },
            { t: "09:21", ok: false }
          ],
          explain: "09:12 is the first sign-in from an unknown device in another country."
        },
        {
          id: "q4b", type: "radio", points: 5, keepOrder: false,
          text: "Why can the 09:12 sign-in not be Sara?",
          options: [
            { t: "At 08:58 she was on her laptop in Dubai, so she cannot be in Norway 14 minutes later", ok: true },
            { t: "Because the sign-in was successful", ok: false },
            { t: "Because Sara never travels", ok: false }
          ],
          explain: "Being in two far-apart places within minutes is impossible. This is a classic sign of a stolen password."
        },
        {
          id: "q4c", type: "radio", points: 5, keepOrder: false,
          text: "What was the FIRST thing the attacker changed?",
          options: [
            { t: "Made all new emails be copied to an outside address", ok: true },
            { t: "Changed Sara's password", ok: false },
            { t: "Deleted Sara's old emails", ok: false },
            { t: "Sent emails to colleagues", ok: false }
          ],
          explain: "The copy setting (09:14) lets the attacker keep reading Sara's mail even after her password is changed, until the setting is switched off."
        }
      ]
    },
    {
      id: "q5", title: "The payment request", evidence: "e4",
      hint: "This email really did come from Sara's account. So which clues are about what it asks, not who sent it?",
      parts: [
        {
          id: "q5a", type: "radio", points: 5, keepOrder: false,
          text: "Why might Rami believe this email?",
          options: [
            { t: "It really comes from Sara's own account, so the name and address look right", ok: true },
            { t: "Because attachments are always safe", ok: false },
            { t: "Because it was sent during working hours", ok: false }
          ],
          explain: "The attacker is using Sara's real, hacked account, so the sender looks perfectly normal."
        },
        {
          id: "q5b", type: "check", pick: 2, mode: "all", points: 5,
          text: "Choose TWO things that should make Rami suspicious. (Both must be right to earn the points.)",
          options: [
            { t: "Pressure to pay today", ok: true },
            { t: "New bank details", ok: true },
            { t: "\"Don't call me\"", ok: true },
            { t: "It uses Sara's name", ok: false },
            { t: "It was sent at 09:21", ok: false }
          ],
          explain: "Pressure to pay today, new bank details and \"don't call me\" are all red flags. Any two of them earn the points."
        },
        {
          id: "q5c", type: "radio", points: 5, keepOrder: false,
          text: "What should Rami do before paying?",
          options: [
            { t: "Call Sara or the supplier on a number he already has, and ask a second person to approve the payment", ok: true },
            { t: "Reply to the email and ask if it is really Sara", ok: false },
            { t: "Pay half now and half later", ok: false }
          ],
          explain: "Replying goes straight back to the attacker. Always verify by phone on a number you already know, and get a second approval."
        }
      ]
    },
    {
      id: "q6", title: "Sara's mistakes", evidence: "e5",
      hint: "Read Sara's statement slowly. Look for what she did with the email, the page, her password and her phone.",
      parts: [
        {
          id: "q6a", type: "check", pick: 3, per: 5,
          text: "Choose THREE mistakes Sara made.",
          options: [
            { t: "She clicked a button in an email instead of opening the website herself", ok: true },
            { t: "She ignored the odd-looking address because she was in a hurry", ok: true },
            { t: "She typed her password into a page she had not checked", ok: true },
            { t: "She used the same password for other accounts", ok: true },
            { t: "She did not use two-step verification (the code on her phone)", ok: true },
            { t: "She used a laptop", ok: false },
            { t: "She used her work email", ok: false },
            { t: "She closed the page", ok: false }
          ],
          explain: "Five of these are real mistakes (any three earn full points). Using a laptop or a work email is not a mistake."
        }
      ]
    },
    {
      id: "q7", title: "What to do now", evidence: "e3",
      hint: "Think about who to tell, how to lock the door again, and how to stop the money leaving.",
      parts: [
        {
          id: "q7a", type: "check", pick: 3, per: 5,
          text: "It is 09:30. Choose THREE things Sara and the company should do right now.",
          options: [
            { t: "Report it to IT or Security immediately", ok: true },
            { t: "Change Sara's password from a safe device, and change the same password anywhere else she used it", ok: true },
            { t: "Turn off the setting that copies her emails to an outside address", ok: true },
            { t: "Turn on two-step verification", ok: true },
            { t: "Warn colleagues, and tell Finance to stop the payment", ok: true },
            { t: "Wait and see if it happens again", ok: false },
            { t: "Delete the email and tell nobody", ok: false },
            { t: "Reply to the attacker and ask them to stop", ok: false }
          ],
          explain: "Five of these are good responses (any three earn full points). Waiting, hiding it or replying to the attacker makes things worse."
        }
      ]
    }
  ],

  rules: [
    "Check before you click: look at the sender's address and the web address, and slow down when a message rushes you.",
    "Use a different password for every important account, and turn on two-step verification.",
    "Report quickly, and confirm any payment or bank-detail change by phone using a number you already have."
  ],

  settings: { bonusSeconds: 1200, bonusPoints: 5, hintCost: 3, maxHints: 2 },
  ranks: [
    { min: 85, name: "Chief Cyber Detective" },
    { min: 60, name: "Cyber Detective" },
    { min: 0, name: "Junior Detective" }
  ]
};

if (typeof module !== "undefined") { module.exports = CASE; }
