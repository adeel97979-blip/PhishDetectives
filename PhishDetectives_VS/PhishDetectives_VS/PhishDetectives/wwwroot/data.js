/* Phish Detectives data. Shared by the website (app.js) and the Word document builder. */
var CASE = {
  title: "Phish Detectives: The Tuesday Morning Hack",
  company: "BrightPath Logistics",
  realDomain: "brightpath-logistics.com",
  scenario:
    "Sara works at BrightPath Logistics, a made-up company. On Tuesday at 08:55 she received an email from \"IT Support\". " +
    "By 09:30 her colleagues were getting strange messages from her account, and Rami in Finance had been asked to pay an urgent invoice. " +
    "You are the detective team. Read the story from the first email to Sara's statement, use the evidence inside it to find out what happened, and answer the questions. " +
    "All names, companies and addresses in this case are invented.",

  evidence: [
    {
      id: "e1", time: "08:55", story: "It starts like any other Tuesday. Sara opens her inbox and finds a message from \"IT Support\".", tab: "1. The email", title: "Evidence 1: The email Sara received", subtitle: "Tuesday, 08:55",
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
      id: "e2", time: "09:00", story: "Later, the investigators check Sara's computer and find three web addresses linked to that morning. Only one belongs to the real company.", tab: "2. Web addresses", title: "Evidence 2: Three web addresses found on Sara's computer",
      subtitle: "Only one leads to the real BrightPath website. (Nobody clicks these. They are just text.)",
      type: "links",
      items: [
        ["A", "https://brightpath-logistics.com/mail"],
        ["B", "https://brightpath-logistics.com.verify-account.net/mail"],
        ["C", "https://brightpath-logistlcs.com/mail"]
      ]
    },
    {
      id: "e3", time: "09:12", story: "Minutes later, something strange happens in Sara's mailbox. The investigators pull the activity list for Monday and Tuesday.", tab: "3. Activity list", title: "Evidence 3: Sara's mailbox activity list", subtitle: "Monday and Tuesday",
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
      id: "e4", time: "09:21", story: "At 09:21 an email lands in Rami's inbox in Finance. It appears to come from Sara.", tab: "4. Payment email", title: "Evidence 4: An email sent from Sara's account to Rami in Finance", subtitle: "Tuesday, 09:21",
      type: "email",
      from: "Sara <sara@brightpath-logistics.com>",
      subject: "Urgent payment",
      body: [
        "Hi Rami, please pay the attached invoice today. Our supplier changed bank accounts, and the new details are in the attachment. I am in a meeting and cannot talk, so please do it quickly and don't call me.",
        "Thanks, Sara"
      ]
    },
    {
      id: "e5", time: "10:15", story: "By mid-morning Sara sits down with the investigators and tells them what she did.", tab: "5. Sara's statement", title: "Evidence 5: Sara's statement to the investigators", subtitle: "Tuesday, 10:15",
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
      hint: "Look at the tone, the deadline, the greeting and the spelling. A normal email has none of these problems.",
      parts: [
        {
          id: "q2a", type: "sort", per: 3,
          text: "Drag each clue into the right box: is it a warning sign, or is it normal?",
          buckets: ["Warning sign", "Normal"],
          items: [
            { t: "It pressures you: \"within 1 hour\"", b: 0 },
            { t: "The greeting is generic: \"Dear Employee\"", b: 0 },
            { t: "A spelling mistake: \"verify you account\"", b: 0 },
            { t: "It has a signature at the bottom", b: 1 },
            { t: "It was sent on a Tuesday", b: 1 }
          ],
          explain: "Pressure, a generic greeting and spelling mistakes are classic warning signs (so are threats of loss and the lookalike sender address). A signature and the day of the week are normal and prove nothing."
        }
      ]
    },
    {
      id: "q3", title: "Real or fake address?", evidence: "e2",
      hint: "Read each address from the left only until the first single slash. That part shows who really owns it.",
      parts: [
        {
          id: "q3a", type: "match", per: 5,
          text: "Match each web address to the right verdict. Drag a verdict onto its address.",
          pairs: [
            { p: "Address A: https://brightpath-logistics.com/mail", a: "Real BrightPath website" },
            { p: "Address B: https://brightpath-logistics.com.verify-account.net/mail", a: "Fake: the real owner is verify-account.net, and the company name is only a decoy at the front" },
            { p: "Address C: https://brightpath-logistlcs.com/mail", a: "Fake: the company name is misspelled (\"logistlcs\" has an \"l\" where the \"i\" should be)" }
          ],
          extras: ["Fake: it is too long to be real", "Real: it contains the word \"mail\""],
          explain: "Address A ends with brightpath-logistics.com right before the first single slash. In Address B the owner is verify-account.net, and \"brightpath-logistics.com\" is just a decoy placed in front. Address C swaps one letter: logistlcs instead of logistics. Length and the word \"mail\" prove nothing."
        }
      ]
    },
    {
      id: "q4", title: "The activity list", evidence: "e3",
      hint: "Compare the 08:58 line with the 09:12 line. Where was Sara, and where was \"Sara\" 14 minutes later?",
      parts: [
        {
          id: "q4a", type: "order", per: 1,
          text: "Drag the events into the order they happened, from first to last.",
          items: [
            "Sara receives the fake \"IT Support\" email",
            "Sara signs in from her laptop in Dubai",
            "Someone signs in from Norway on an unknown device",
            "A setting is changed so all new emails are copied to an outside address",
            "14 emails are sent to Sara's colleagues"
          ],
          explain: "The fake email arrives at 08:55 and Sara signs in at 08:58. At 09:12 the attacker signs in from Norway, at 09:14 they change the copy setting, and at 09:21 they send the emails."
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
      hint: "Read Sara's statement slowly. Look for what she did with the email, her password and her phone.",
      parts: [
        {
          id: "q6a", type: "match", per: 5,
          text: "Match each thing Sara did to the safe habit that would have protected her.",
          pairs: [
            { p: "\"I got an email from IT ... so I clicked the button.\"", a: "Open the website yourself by typing its address, instead of clicking in an email" },
            { p: "\"I use the same password for my email and my shopping account.\"", a: "Use a different password for every important account" },
            { p: "\"I don't use the code on my phone for logging in because it's annoying.\"", a: "Turn on two-step verification" }
          ],
          extras: ["Delete every email as soon as you read it"],
          explain: "Clicking the button gave the attacker a way in, so type the address yourself. A reused password lets one leak open many accounts, so use a different one each time. Without two-step verification, a stolen password is enough, so turn it on."
        }
      ]
    },
    {
      id: "q7", title: "What to do now", evidence: "e3",
      hint: "Think about who to tell, how to lock the door again, and how to stop the money leaving.",
      parts: [
        {
          id: "q7a", type: "sort", per: 3,
          text: "It is 09:30. Drag each action into the right box.",
          buckets: ["Do this now", "Never do this"],
          items: [
            { t: "Report it to IT or Security immediately", b: 0 },
            { t: "Warn colleagues, and tell Finance to stop the payment", b: 0 },
            { t: "Change Sara's password from a safe device, and switch off the setting that copies her emails", b: 0 },
            { t: "Wait and see if it happens again", b: 1 },
            { t: "Delete the email and tell nobody", b: 1 }
          ],
          explain: "Report fast, stop the payment and lock the account again (new password, copy setting off, and turn on two-step verification). Waiting, or hiding it, makes things worse."
        }
      ]
    }
  ],

  rules: [
    "Check before you click: look at the sender's address and the web address, and slow down when a message rushes you.",
    "Use a different password for every important account, and turn on two-step verification.",
    "Report quickly, and confirm any payment or bank-detail change by phone using a number you already have."
  ],

  settings: { bonusSeconds: 1200, bonusPoints: 5, hintCost: 3, maxHints: 2, certificateMin: 80 },
  ranks: [
    { min: 85, name: "Chief Cyber Detective" },
    { min: 60, name: "Cyber Detective" },
    { min: 0, name: "Junior Detective" }
  ]
};

if (typeof module !== "undefined") { module.exports = CASE; }
