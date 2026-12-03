/**
 * survey-data.js — "My Threat Model" (MTM) — Survey content data layer.
 * Pure data, no logic. Consumed by survey-engine.js and ui.js.
 */
var MTM_DATA = (() => {

  const ANSWER_LABELS = {
    not_important: 'Not Important',
    somewhat: 'Somewhat Important',
    very: 'Very Important'
  };

  const POINTS = {
    not_important: 0,
    somewhat: 5,
    very: 10
  };

  const SCREEN = {
    intro: 'First, a quick check: do any of these describe your situation?',
    hint: 'Select all that apply. Your answers shape your results and are never shared.',
    items: [
      {
        id: 'activist',
        text: 'I am an activist or community organizer.',
        riskFloor: 'moderate',
        advice: 'Depending on what you are organizing for or against, these roles generally draw extra scrutiny. How you organize, participate, coordinate, and associate with a movement and its members can matter greatly. Think of all the data points you create along the way: group memberships, event RSVPs, donation records, web domain purchases, files printed at a copy centre, your phone’s contacts... If anyone was interested in stopping or slowing you, you wouldn\u2019t want to make it easy for them. Use tools to compartmentalize your “activist persona” from your real one: email aliases, burner numbers, end-to-end encrypted messengers, nicknames, concealing clothing, etc. Think through how serious the risks may be, and take creative precautions.'
      },
      {
        id: 'harmed',
        text: 'Someone (a partner, family member, stalker, etc.) is trying to harm me or cause trouble.',
        riskFloor: 'strict',
        advice: 'Your first priority is making sure they can’t access any of your devices or accounts. Change your passwords, use the “log out of all sessions”, and add two factor authentication. If you\u2019re concerned they can track your phone or activity, a factory reset would be wise. Next, tamp down on leaky information points: set your social profiles to private (better yet, deactivate them); use alias information for virtually everything; pay with cash; get new, anonymous mobile phone service (with a new phone number); use a private chat app like Signal instead of standard texting and calling; get a personal mailbox (e.g., UPS Store) and set anything tied in your true name to that address instead. If necessary, alert the authorities. Consider relocating to somewhere safe, and make a plan with someone very trustworthy to do safety check-ins. You may need to consult an organization who can assist in extreme situations.'
      },
      {
        id: 'reproductive',
        text: 'My reproductive or healthcare choices could expose me to legal or other consequences.',
        riskFloor: 'moderate',
        advice: 'Treat health data as evidence. Use period, fertility, and medication apps only if they store data locally on your device (many sync to cloud servers that can be subpoenaed), and disable cloud sync on any you keep. Search for clinics, medications, or health information in a private browsing window or through a search engine that doesn\u2019t log your identity, and don\u2019t sign into accounts while doing so. Leave your phone at home or powered off for appointments at sensitive locations — even if a clinic visit feels routine, your phone\u2019s location history is the most subpoena-friendly record that exists. Know that in jurisdictions with restrictive laws, digital evidence (searches, app logs, messages about pregnancy decisions) has already been used in prosecutions. If you\u2019re helping someone else access care, the same rules apply with higher stakes: separate devices, cash or prepaid payment for anything related, and nothing in writing you wouldn\u2019t want read aloud in a courtroom.'
      },
      {
        id: 'repressive_gov',
        text: 'My government has repressive policies (limited civil rights, internet firewalls, etc.).',
        riskFloor: 'strict',
        advice: 'Depending on where you live, you could face severe punishment for engaging in privacy-centric activities, like using a VPN. Accordingly, you should have a clear understanding of any legal jeopardy you face for attempting to use privacy tools. Once you assess risks, then you can begin developing an appropriate plan to acquire and use the necessary tools and resources. Another important consideration: device seizure. If you live in a country with key disclosure laws, your device may be considered evidence, and you should act accordingly. Minimize or eliminate sensitive data from your device, or (depending on your liability and risk-tolerance) store it in a hidden, encrypted volume.'
      },
      {
        id: 'identity_targeted',
        text: 'People target me because of my identity (LGBTQ+, religion, ethnicity, etc.).',
        riskFloor: 'moderate',
        advice: 'Discrimination and harassment based on your identity and expression is a real threat and reality for many people. Unfortunately, it also varies heavily depending on where you live. If you are fortunate enough to live in an area where your identity is more broadly welcome, you may have relatively little to worry about, and need only take basic precautions. If you are less fortunate, you may need to consider much more aggressive steps. Become familiar with identity compartmentalization, and take advantage of tools that allow you to use alias information, especially email addresses and phone numbers. Use secure, end-to-end encrypted messaging to keep your communications private. If your identity is already known, take steps to conceal your location: check which apps are granted location service permissions and revoke as required; get mobile service and internet in an alias name; turn off wireless signals like WiFi and Bluetooth when not in active use.'
      },
      {
        id: 'journalist',
        text: 'I report on or expose wrongdoing by governments, corporations, or powerful people.',
        riskFloor: 'strict',
        advice: 'Your exposure runs through your sources and your materials: assume both are targets. Sources: Signal with disappearing messages as the default channel, no cloud backup of those conversations, and never metadata-linking a source (calling them via identifiable channels before switching to secure ones leaks the association anyway). Materials: an encrypted volume (VeraCrypt, or an E2EE provider) with the key held by you alone, and legal-aware storage — where your notes live determines whether they\u2019re shielded. Devices at borders: the seizure-scenario habits apply. If you\u2019re blowing the whistle rather than covering wrongdoing: lawyers first, do not investigate from work devices, and know employer-monitoring norms (your work laptop belongs to them in fact if not law).'
      },
      {
        id: 'public_figure',
        text: 'I am a public figure (politician, celebrity, influencer, corporate executive, etc.).',
        riskFloor: 'moderate',
        advice: 'Visibility makes you a cloning, impersonation, and location target regardless of your opinions about privacy. Minimum posture: verified/official channels declared prominently, so impersonators are contradicted on sight; address-protection as routine (the Data Brokers address-removal advice is mandatory for you, not optional); a public-facing contact alias rather than your real channels; and the verification safe-word protocol from the Social Exposure section — your family is the attack surface for voice-clone scams claiming to be you. Consider a security review if threats have arrived: public-figure risk escalation follows visible controversy, not a schedule.'
      },
      {
        id: 'other',
        text: 'Some other situation draws heavy scrutiny to me.',
        riskFloor: 'moderate',
        advice: 'We can\u2019t know your specifics, so here\u2019s the framework: define who\u2019s scrutinizing and what they\u2019d do with what they find — then work backwards. Almost every high-scrutiny situation is served by the same core: compartmentalize identities, encrypt what matters, minimize what\u2019s collected about you in the first place, and keep recovery pathways (the "forgot password" flows) locked down, since those bypass everything else. Your category results are tailored to your stated values — read the ones you scored low with the extra skepticism an elevated-risk situation deserves.'
      },
      {
        id: 'none',
        text: 'None of the above.',
        riskFloor: 'none',
        mutuallyExclusive: true,
        advice: ''
      }
    ]
  };

  const CATEGORIES = [
    /* ------------------------------ PHYSICAL ------------------------------ */
    {
      id: 'physical',
      name: 'Physical Security',
      cores: [
        {
          id: 'physical_home',
          text: '...keep my home and belongings safe from intruders.',
          adviceTitle: 'Protecting your home and belongings from intruders...',
          advice: 'Upgrade your home\u2019s locks and use enhanced door strike plates (if necessary, to withstand attempted forced entry). If you\u2019re traveling, don\u2019t let it appear that way. Use devices like TV simulators, lamp timers, and a playing radio; have a trusted neighbour park in your driveway and collect your mail and deliveries; hire someone to cut your grass regularly; leave dirty work boots outside your front door, or a big dog bowl. Inside, keep your possessions secure in a well hidden, fireproof safe (preferably one that is very heavy and bolted to the floor, or difficult to move). Consider using decoys (an easy-to-find safe, cheap costume-grade jewelry on the counter, etc).'
        },
        {
          id: 'physical_documents',
          text: '...protect my identity documents (passport, driver\u2019s license, etc.) from being stolen or misused.',
          adviceTitle: 'Protecting sensitive identity documents...',
          advice: 'Only keep what you need with you. Wherever possible, decline to allow non-government parties to make copies of or scan your ID (stores that sell alcohol, tobacco, and marijuana; for returns at retailers; activating mobile phone service, etc.). Sensitive documents like bank statements, tax information, and health records should be securely shredded, not thrown away with landfill waste.'
        },
        {
          id: 'physical_cards',
          text: '...avoid my debit or credit cards being skimmed or fraudulently charged.',
          adviceTitle: 'Avoiding fraudulent charges...',
          advice: 'Card skimming/shimming is less common as contactless payments increase in popularity, but the risk still exists. Tap your card or chip it; avoid swiping (and if you must, inspect the equipment for signs of skimmers first). Contactless is not without risks either, however, and “ghost tapping” is a real risk. For high-risk environments, consider using a faraday bag for your wallet and/or phone, or using RFID/NFC blocking cards. For online payments, use virtual cards so that your real card number is not compromised in the event of a data breach.'
        }
      ],
      conditionals: [
        {
          id: 'physical_smart_devices',
          question: 'Do you use smart home devices (cameras, locks, doorbells, speakers)?',
          answerType: 'single',
          triggers: [{ coreId: 'physical_home', minLevel: 'somewhat' }],
          options: [
            {
              id: 'several', text: 'Several',
              advice: 'Each device is a camera or microphone with an internet connection: audit the fleet — change default passwords, enable two-factor on every vendor account, update firmware, and check which features record continuously vs. on-event. Two decisions matter most: prefer cameras with local or end-to-end encrypted storage over cloud-only (footage of your home shouldn\u2019t live on someone else\u2019s servers, where it\u2019s subpoena-able), and be aware doorbell/camera footage has been willingly shared with police by some vendors without warrants — check your vendor\u2019s policy and opt out where offered.'
            },
            {
              id: 'one_two', text: 'One or two',
              advice: 'Same checklist, smaller surface: change the default password, turn on 2FA for its account, and check its cloud policy before assuming footage is yours. One habit prevents most compromises of single devices: automatic updates enabled and vendor still actively supporting the product. Abandoned firmware is the front door.'
            },
            {
              id: 'none_owned', text: 'None',
              advice: 'You\u2019ve avoided the vector entirely — cheap security, and worth weighing against convenience when tempted by sales. If you add one later, the camera-storage and footage-sharing questions above are the two to ask before buying, not after.'
            },
            {
              id: 'planning', text: 'Planning to add some',
              advice: 'Buy on three criteria: local or E2EE storage option, a vendor with a published (and readable) law-enforcement-request policy, and an automatic-update commitment. Price differences between good and bad devices are shrinking; the privacy differences aren\u2019t.'
            }
          ]
        }
      ]
    },

    /* ------------------------------- DIGITAL ------------------------------ */
    {
      id: 'digital',
      name: 'Digital Accounts & Devices',
      cores: [
        {
          id: 'digital_accounts',
          text: '...protect my online accounts from being hacked or taken over.',
          adviceTitle: 'Avoiding account hacking and takeovers...',
          advice: 'Don’t recycle or reuse your email, phone number, usernames, and passwords across services. Use a trustworthy password manager, turn on two-factor authentication (2FA), and use email aliases. Using alias phone numbers is a bit more complicated, but still a viable and preferable option.'
        },
        {
          id: 'digital_files',
          text: '...prevent losing my photos, documents, and other files if a device fails or is lost.',
          adviceTitle: 'Preventing data loss...',
          advice: 'Back up your photos, messages, files, and other data frequently using the 3-2-1 Method. When choosing a cloud provider, look for ones that offer end-to-end encryption.'
        },
        {
          id: 'digital_network',
          text: '...keep my home Wi-Fi network and connected devices from being accessed or monitored by others.',
          adviceTitle: 'Guardian your home network and devices...',
          advice: 'Make sure your router is using a secure authentication protocol, ideally WPA3-SAE, and set a strong password to join the network. Always keep the firmware up to date. Consider isolating \u201cuntrustworthy\u201d devices (like smart bulbs, or a friend\u2019s laptop) to a guest network or other VLAN.'
        }
      ],
      conditionals: [
        {
          id: 'digital_backup_privacy',
          question: 'Where do your backups live?',
          answerType: 'single',
          triggers: [{ coreId: 'digital_files', minLevel: 'somewhat' }],
          options: [
            {
              id: 'cloud_plain', text: 'Cloud backup (Dropbox, iCloud, Google Drive, etc.)',
              advice: 'Your files are readable by the provider unless the service is zero-knowledge/end-to-end encrypted — their terms almost always say so, and cloud breaches have exposed stored documents. Two paths: an E2EE provider (Proton Drive, Tresorit, Sync.com) for what matters, or encrypt before uploading with a client-side tool (Cryptomator, VeraCrypt) — then any provider is fine, including the cheap ones.'
            },
            {
              id: 'local_only', text: 'Local backups (external hard drive, memory card, flash drive, etc.)',
              advice: 'You\u2019ve solved confidentiality; your exposure is the fire/flood/theft problem — the classic single-location failure the 3-2-1 rule guards against. One copy of anything is zero copies: add an off-site element (encrypted drive at a relative\u2019s house, or encrypted cloud of the worthless-without-your-key variety). Rotate drives; they die too, silently.'
            },
            {
              id: 'mix', text: 'Both cloud and local backups',
              advice: 'Audit which files live where: the rule of thumb is encrypt-or-move anything that would embarrass or endanger you if the provider\u2019s staff or a breach exposed it, and keep the merely-bulky (media libraries) in plain cloud for convenience. The mix is the correct architecture; the mistake is not drawing the line deliberately.'
            },
            {
              id: 'none_have', text: 'I don\u2019t have any backups',
              advice: 'Drives fail, phones fall in water, laptops get stolen — losing files is a when-not-if problem. The 3-2-1 rule fits on a sticky note: 3 copies, 2 different media (e.g., laptop + external drive), 1 off-site (any cloud service counts). Automate it — software that backs up silently beats a discipline you\u2019ll forget. Phone users: turn on automatic photo backup somewhere, today.'
            }
          ]
        }
      ]
    },

    /* --------------------------- COMMUNICATIONS -------------------------- */
    {
      id: 'communications',
      name: 'Communications',
      cores: [
        {
          id: 'communications_carriers',
          text: '...keep my calls and messages private from my carrier and the platforms they run through.',
          adviceTitle: 'Prevent carriers/platforms from knowing your communications...',
          advice: 'Avoid using standard phone calls and text messaging. At a minimum, use RCS, though be aware of its current limitations. Ideally, use an end-to-end encrypted chat app like Signal. WhatsApp is a popular solution, but is owned by Meta and collects metadata; evaluate whether that violates your threat model.'
        },
        {
          id: 'communications_recipients',
          text: '...ensure only the people I\u2019m talking to can read or hear my communications.',
          adviceTitle: 'Keeping your communications confidential...',
          advice: 'Use a secure and private chat app (like Signal) for calls, video, and text messaging. For email, look for end-to-end encrypted providers that have been audited and are verifiable (open source).'
        },
        {
          id: 'communications_abuse',
          text: '...keep my phone number and email address from being used to spam, harass, or find me.',
          adviceTitle: 'Protecting your phone number and email address...',
          advice: 'Compartmentalize your digital identity by using unique identifiers wisely. For instance, don’t reuse usernames across platforms, and use different email aliases for everything. When you must reuse an identifier (like a phone number), consider “grouping” it with other appropriate use cases. For example: if you have three phone numbers at your disposal, one might be reserved for family and friends, another for your employer and work contacts, and the third for all medical providers. The more you compartmentalize and fragment your identity, the more difficult it is to string all the pieces back together to find you.'
        }
      ],
      conditionals: [
        {
          id: 'communications_messaging_habits',
          question: 'Quick check: how do you message day to day?',
          answerType: 'single',
          triggers: [{ coreId: 'communications_recipients', minLevel: 'somewhat' }],
          options: [
            /* Original file had no advice for this option; kept as-is.
               Fill in advice before shipping. */
            { id: 'sms', text: 'Mostly standard SMS and regular phone calls' },
            {
              id: 'e2ee_all', text: 'An encrypted app (Signal, WhatsApp, etc.) for everything',
              advice: 'You\u2019ve done the migration; consistency tips: disappearing messages on by default, PIN/screen lock on the app itself (messages on a stolen unlocked phone are not encrypted-in-transit anymore, they\u2019re plaintext in hand), disable unencrypted SMS fallback where possible, and check notification content settings — lock-screen previews can leak message content to anyone in eyeshot. Convincing contacts remains the long-term work; lead by ease, not lecture.'
            },
            {
              id: 'e2ee_mixed', text: 'Encrypted app for some things, SMS/calls for the rest',
              advice: 'The gap is where conversations wander: planning drifts back to group texts, the sensitive detail arrives in SMS by habit. Fixes: make the E2EE app the default (so starting a chat there is friction-free and SMS requires effort), move recurring group conversations wholesale rather than per-message, and agree on one channel with your sensitive-contact people (\u201canything medical/legal goes here\u201d). Consistency, not perfection.'
            },
            {
              id: 'unsure', text: 'Not sure what my apps use',
              advice: 'Fair answer — the labels are confusing. Thirty-second check: open your texting app; if it\u2019s your phone\u2019s stock \u201cMessages\u201d with no encryption branding, those are SMS — carrier-readable. If it\u2019s WhatsApp, chats are E2EE but backups may not be (Settings \u2192 Chats \u2192 Chat backup: check \u201cend-to-end encrypted backup\u201d). If it\u2019s iMessage, blue bubbles are E2EE, green are SMS. One check settles it, and the adoption advice above applies with your answer in hand.'
            }
          ]
        }
      ]
    },

    /* ------------------------------ FINANCIAL ----------------------------- */
    {
      id: 'financial',
      name: 'Financial Privacy',
      cores: [
        {
          id: 'financial_purchases',
          text: '...make purchases without merchants or banks linking them to my identity.',
          adviceTitle: 'Purchase privacy...',
          advice: 'Use cash wherever possible. When you can\u2019t, use virtual cards that allow for custom billing names and addresses, or use a private cryptocurrency like Monero or Zcash.'
        },
        {
          id: 'financial_bank_profile',
          text: '...prevent my bank from building a profile of my spending habits.',
          adviceTitle: 'Preventing your bank from profiling you...',
          advice: 'Limit non-cash transactions and use alternative payment methods instead. Review your bank\u2019s privacy policy and opt out of data sharing if possible.'
        },
        {
          id: 'financial_identity_theft',
          text: '...protect myself from identity theft and fraudulent accounts opened in my name.',
          adviceTitle: 'Preventing identity theft...',
          advice: 'Be judicious about who can see, scan, and copy your identity documents (if they aren\u2019t the government or your bank, they probably don\u2019t need it). Check the major credit bureaus in your country and place a credit freeze if possible.'
        }
      ],
      conditionals: [
        {
          id: 'financial_payment_habits',
          question: 'How do you pay for most everyday purchases?',
          answerType: 'single',
          triggers: [
            { coreId: 'financial_purchases', minLevel: 'somewhat' },
            { coreId: 'financial_bank_profile', minLevel: 'somewhat' }
          ],
          options: [
            { id: 'cash', text: 'Cash' },
            {
              id: 'debit', text: 'Debit card',
              advice: 'Weakest consumer protections in the card family: debit fraud pulls from your own money, and disputes can freeze your actual balance for weeks. If identity theft is your core concern, shifting everyday spend to a credit card (disputed charges never leave your pocket) is the single highest-leverage swap. If you avoid credit by preference, NFC payments or virtual numbers reduce the number shown.'
            },
            {
              id: 'credit', text: 'Credit card',
              advice: 'Strong fraud position; the residual exposure is the data trail (issuer analytics, loyalty linkage) — the Purchase Privacy advice covers that. One refinement: virtual card numbers for online shopping make merchant breaches burn a disposable number instead of your real one.'
            },
            {
              id: 'nfc', text: 'Phone (NFC wallet)',
              advice: 'Technically the strongest in-store position (tokenized — the terminal never sees your real number) with the caveat that the wallet\u2019s owner (Apple/Google) learns plenty through usage. It\u2019s a good position; the exposure moves up-stack to the ecosystem, not down to the terminal.'
            },
            {
              id: 'crypto', text: 'Cryptocurrency',
              advice: 'Most cryptocurrencies are pseudonymous, not anonymous: every transaction is on a permanent public ledger, and chain-analysis firms routinely de-anonymize wallets. Bitcoin with a KYC exchange is arguably more traceable than a card. If crypto is your tool, privacy-focused coins (Monero) are the honest choice, and acquisition method matters as much as spending method.'
            },
            {
              id: 'mixed_pay', text: 'A mix of the above',
              advice: 'The mix is the correct architecture; the mistake is not drawing the line deliberately. Assign the sensitive purchases to the unlinkable methods (cash, privacy coins) and let the mundane ones ride the convenient rails. See the Purchase Privacy advice for where each method\u2019s trail ends up.'
            }
          ]
        },
        {
          id: 'financial_credit_freeze',
          question: 'Have you placed a credit freeze with the credit bureaus?',
          answerType: 'single',
          triggers: [{ coreId: 'financial_identity_theft', minLevel: 'very' }],
          options: [
            {
              id: 'frozen_yes', text: 'Yes',
              advice: 'You\u2019ve deployed the strongest measure; maintenance tip: store the PINs/unfreeze credentials in your password manager, and re-verify annually that freezes are still in place — bureaus have had \u201cglitches.\u201d'
            },
            {
              id: 'frozen_no', text: 'No',
              advice: 'The freeze is free, legal, and the strongest identity-theft defense that exists — it makes new-account fraud essentially impossible while frozen. Fifteen minutes at each bureau\u2019s fraud site, keep the PINs. Do it this week. Common misconceptions, cleared: it never affects your credit score, it doesn\u2019t make switching phone plans or jobs harder (employers do soft pulls that don\u2019t require unfreezing), and it doesn\u2019t touch your existing accounts.'
            },
            {
              id: 'frozen_unsure', text: 'Not sure what that is',
              advice: 'Quick primer: a credit freeze locks your credit file so nobody (including you) can open new credit without lifting it — new accounts in your name become nearly impossible to open. Free by federal law, doesn\u2019t affect your score, reversible in minutes when you apply for something. Start with the three bureaus\u2019 fraud websites — Equifax, Experian, TransUnion — and freeze at all three.'
            }
          ]
        }
      ]
    },

    /* ------------------------------- BROKERS ----------------------------- */
    {
      id: 'brokers',
      name: 'Data Brokers & Profiling',
      cores: [
        {
          id: 'brokers_isp',
          text: '...keep my internet provider from recording and selling my browsing activity.',
          adviceTitle: 'Keep your internet activity private from your ISP...',
          advice: 'Route your device traffic through a VPN or Tor at all times. At home, use a WiFi router that allows configuration of a network-wide VPN or Tor. If possible, set up your internet service anonymously using alias information.'
        },
        {
          id: 'brokers_address_phone',
          text: '...keep my home address and phone number from being easily found or purchased online.',
          adviceTitle: 'Don\u2019t appear on people search sites...',
          advice: 'Avoid inputting your real name, address, email, and phone number into services wherever possible; use alias information instead (defensive disinformation). Opt out of data broker and people-finder sites either manually (preferred) or through a reliable service provider. Put valuable assets like your home or vehicle in a trust or anonymous company if possible.'
        },
        {
          id: 'brokers_location',
          text: '...keep my real-time location from being tracked through my phone.',
          adviceTitle: 'Tracking your real time location...',
          advice: 'Turn off Location Services (LS) when you don\u2019t need them. Review which apps have LS permissions and revoke it if it\u2019s not absolutely critical to the app\u2019s function (e.g., enabling LS for a maps app makes sense, enabling it for Netflix doesn\u2019t).'
        },
        {
          id: 'brokers_profiles',
          text: '...keep companies from building profiles of my interests and beliefs for marketing.',
          adviceTitle: 'Digital dossier about you...',
          advice: 'Limit or ditch social media. Use alias information to make purchases anonymously. Use privacy-respecting browsers and install uBlock Origin on them. Consider using a DNS filter as a stop gap for other devices (like game consoles, etc.). Avoid “smartify-ing” everything. If something can operate without connecting to the internet, keep it off. Limit or avoid “smart” going forward. Does your doorbell really need a CEO?'
        }
      ],
      conditionals: [
        {
          id: 'brokers_removal_approach',
          question: 'Have you tried removing your personal info from people-search sites?',
          answerType: 'single',
          triggers: [{ coreId: 'brokers_address_phone', minLevel: 'somewhat' }],
          options: [
            {
              id: 'service', text: 'Used a removal service',
              advice: 'Good posture; know its limits: coverage differs meaningfully between services (each has a different broker hit-list, and the big people-search sites are only a fraction of the ecosystem — expect a scan report and verify a sample of removals yourself). Annual reassessment is wise; the landscape shifts fast enough that last year\u2019s best value isn\u2019t necessarily this year\u2019s.'
            },
            {
              id: 'manual', text: 'Done manual opt-outs',
              advice: 'Respect — it\u2019s tedious and you did it anyway. The workflow improvements: screenshot every confirmation (relistings are common and proof speeds re-removal), schedule a quarterly re-scan (brokers relist; it\u2019s by design), and prioritize the top-ten sites rather than exhaustive coverage — 90% of lookups hit the famous ones. Consider automated services for the long tail only; your DIY covers the high-visibility layer fine.'
            },
            {
              id: 'gave_up', text: 'Tried but gave up',
              advice: 'Understandable — opt-out pages are hostile by design (some require scans of ID, which feels backwards and occasionally is). The pragmatic middle: a paid removal service exists precisely because DIY doesn\u2019t scale, and modest-priced options handle the grind. Alternatively, focus only on the top three sites manually (Whitepages, Spokeo, FastPeopleSearch cover most casual searching) and let the rest go — partial beats abandoned.'
            },
            {
              id: 'didnt_know', text: 'Didn\u2019t know this was possible',
              advice: 'You\u2019re not alone — most people don\u2019t. The situation in plain terms: dozens of websites republish your name, age, addresses, relatives, and phone numbers, sourced from public records and data breaches. You can force removal via each site\u2019s opt-out process (tedious but effective) or hire services that automate it. Even one afternoon spent on the biggest three sites meaningfully shrinks your casual-searchability. Worth resolving the \u201cmaybe someone\u2019s searching me\u201d worry: search your own name and see what\u2019s out there.'
            }
          ]
        }
      ]
    },

    /* ------------------------------ GOVERNMENT ---------------------------- */
    {
      id: 'government',
      name: 'Government & Political',
      cores: [
        {
          id: 'gov_beliefs',
          text: '...keep my political beliefs and activities from being tracked by my government.',
          adviceTitle: 'Tracking your political beliefs...',
          advice: 'Donate to candidates and organizations anonymously where possible and legal. Use a pseudonym or alias in political activities, online and in-person. Limit or avoid posting, liking, commenting, reacting, or generally engaging with political content on social media.'
        },
        {
          id: 'gov_messages',
          text: '...communicate and organize without my government reading my messages.',
          adviceTitle: 'Government intercepting your communications...',
          advice: 'Use end-to-end encryption when communicating. On mobile messengers, consider apps like Signal (not WhatsApp); for email, consider Aster, Proton, Tuta, or others. Try to organize over secure channels that limit data collection, and avoid coordinating on social media.'
        },
        {
          id: 'gov_protests',
          text: '...participate in protests or dissent without being surveilled, identified, or targeted.',
          adviceTitle: 'Surveillance and targeting at protests...',
          advice: 'Dress plainly and differently than you typically do. Wear obfuscating items like sunglasses, a face mask, and a hat. Cover up tattoos, jewelry, and other identifying features. Leave your phone at home, or keep it in a faraday bag while it\u2019s with you. Take a creative way to the protest, not in your car on your typical route.'
        },
        {
          id: 'gov_alpr',
          text: '...keep my movements and daily patterns from being recorded by automated government surveillance (roadside cameras, plate readers).',
          adviceTitle: 'Government tracking your movement and routines...',
          advice: 'Plan your routes to avoid or minimize automated license plate reader (ALPR) exposure, and take a different route to your destination regularly, if possible. Keep any devices you travel with in airplane mode or in a faraday bag. If you can, switch up your routine often: use public transit, cycle or scooter, walk, use a cab/rideshare, etc. Avoid highly surveilled areas.'
        }
      ],
      conditionals: [
        {
          id: 'gov_third_parties',
          question: 'Who else needs protection when you communicate?',
          answerType: 'multiple',
          triggers: [{ coreId: 'gov_messages', minLevel: 'very' }],
          options: [
            {
              id: 'no_one', text: 'No one — my communications put only me at risk',
              advice: 'Understood — though worth one honest check: metadata is a network map. Even when content is safe, who you talk to and when can implicate others. Your core protections (E2EE messaging, disappearing messages) cover this well enough for a solo threat model.'
            },
            {
              id: 'family', text: 'Family or friends',
              advice: 'Your security is now their security. The pattern that fails: you move to Signal, your family stays on SMS, and the sensitive thread runs on the weakest member\u2019s app. Fixes: get the two or three people who matter onto an E2EE app with you (lead with ease — \u201cjust install this, it works like texting\u201d), verify safety numbers with them, and never brief a vulnerable contact into a sensitive channel without teaching them the basics — an unprotected participant is a listening post.'
            },
            {
              id: 'sources', text: 'Sources, clients, or vulnerable contacts',
              advice: 'This changes the calculus significantly: your channels now protect someone who can\u2019t protect themselves. Non-negotiables: E2EE with disappearing messages as the default, safety-number verification with every source, never contacting a source first through an identifiable channel (call from your real number, then \u201cswitch to Signal\u201d — the association between the two numbers is the leak), and metadata discipline: never name them, never reference their employer or circumstance in messages, assume the metadata is already public. Brief every source on the same rules; a source who doesn\u2019t know the protocol will expose themselves for you.'
            },
            {
              id: 'group', text: 'Members of a group or community I\u2019m associated with',
              advice: 'Group communications fail at the roster: one compromised or careless member exposes everyone in it, and the member list itself is the target. Ground rules worth instituting yourself: screen new members before adding them (voice-verify out of band, not \u201cgot a join request, accepted\u201d), pin the protocol expectations in the chat (real names? photos? nothing sensitive in writing?), and separate the organizing channel from the social channel — the chat where people relax gets screenshotted eventually. You can\u2019t control every member, so design for the assumption that one of them will eventually be careless.'
            },
            {
              id: 'not_sure', text: 'Not sure',
              advice: 'Conservative default: assume your network is exposed and act as if third parties matter. The steps are the same either way — E2EE by default, disappearing messages, and verification habits with your closest contacts. If you discover later that someone in your life is at risk because of what you know or who you talk to, upgrade to the source-protection discipline above.'
            }
          ]
        },
        {
          id: 'gov_protest_phone',
          question: 'If you attend a protest, what\u2019s your phone situation?',
          answerType: 'single',
          triggers: [{ coreId: 'gov_protests', minLevel: 'very' }],
          options: [
            {
              id: 'as_is', text: 'I bring it as-is',
              advice: 'Your phone documents your presence: photos carry embedded location, carriers log which towers you connect to, and police deploy cell-site simulators (Stingrays) that can capture nearby devices\u2019 identifiers. Basics that make a difference at your next event: airplane mode when you don\u2019t need connectivity, a passcode (not biometrics — US courts have generally allowed compelled fingerprint/face unlock but not a passcode), disable Face/Touch ID before arriving, and turn off auto photo upload so any pictures stay local. If you\u2019re going as a participant with nothing to hide, this alone puts you ahead of most attendees.'
            },
            {
              id: 'airplane', text: 'Airplane mode or powered off',
              advice: 'Good baseline. Two upgrades: first, radios don\u2019t always stay off — airplane mode can fail or be re-enabled accidentally, so verify before arrival, ideally before leaving your neighborhood. Second, a powered-off phone pairs again the moment it\u2019s back on, so resist the urge to check the time or snap photos with it at the event — borrow a friend\u2019s photos or shoot on a camera with no connectivity instead.'
            },
            {
              id: 'left_home', text: 'I leave it at home or use a separate device',
              advice: 'You\u2019re already at the recommended practice. Depth tips: a burner only helps if it was purchased with cash, activated far from home, and never connects to your home Wi-Fi or your real accounts — a burner carrying your contact list is just your phone with worse security. Also consider that your absence of a signal at a heavily-monitored event can itself stand out; buddy-system check-ins and a pre-agreed off-site contact can matter more than device choices.'
            },
            {
              id: 'dont_attend', text: 'I don\u2019t attend protests',
              advice: 'No device advice needed — but worth knowing that associations can be inferred even without attending: liking, sharing, or donating to organizing pages leaves records, and group-chat membership is visible to anyone else in the chat. Low-key digital participation has its own (much smaller) footprint.'
            }
          ]
        }
      ]
    },

    /* ------------------------------- HEALTH ------------------------------ */
    {
      id: 'health',
      name: 'Health',
      cores: [
        {
          id: 'health_medical_info',
          text: '...keep my medical information from being shared without my permission.',
          adviceTitle: 'Medical record privacy...',
          advice: 'Check your jurisdiction\u2019s health data privacy regulations and exercise what rights you may have. Remember: health privacy laws do not usually apply to software, so health apps collect, store, sell, and share far more than you think. Exercise caution or even avoid most wearables and health apps unless they are offline-first or offline-only.'
        },
        {
          id: 'health_discrimination',
          text: '...prevent insurers or employers from discriminating against me based on my health data.',
          adviceTitle: 'Discrimination by insurance and employers...',
          advice: 'Segregate your work and personal matters. Personal apps go on personal devices, work apps go on work devices. If you must use specific apps for work, consider using a burner or alternative device.'
        },
        {
          id: 'health_dna',
          text: '...prevent my DNA/genetic information from being shared or sold.',
          adviceTitle: 'Genetic data privacy...',
          advice: 'Abstain from providing samples to DNA-testing companies completely. If you have already provided samples, research the organization to see what options you have for opting out of data sharing. If you have not, but someone in your near family has provided a sample, you should still research accordingly.'
        }
      ],
      conditionals: [
        {
          id: 'health_apps',
          question: 'How do your health apps handle their data?',
          answerType: 'single',
          triggers: [
            { coreId: 'health_discrimination', minLevel: 'somewhat' },
            { coreId: 'health_dna', minLevel: 'somewhat' }
          ],
          options: [
            {
              id: 'cloud_sync', text: 'Apps with cloud sync',
              advice: 'This is the pipeline feeding the concern: cycle, symptom, and medication trackers that sync to vendor servers put intimate data on servers that can be breached, subpoenaed, or mined for marketing. Fixes in order of strength: switch to a local-only app (they exist for every category — look for \u201cno cloud account\u201d in the description), or at minimum check whether the service offers true end-to-end encryption (most don\u2019t), and disable any optional sharing with \u201cpartners\u201d or analytics.'
            },
            {
              id: 'local_only', text: 'Local-only apps',
              advice: 'Right architecture; three maintenances: verify the local app actually has no network permission (a firewall app can confirm), back up deliberately — local-only means you are responsible for the copy — and beware the export trap: exporting data to an emailed file sends it straight to a cloud anyway.'
            },
            {
              id: 'avoid', text: 'I avoid health apps',
              advice: 'Valid strategy — nothing collected is the strongest privacy control that exists. What remains: connected devices you carry anyway (phones count steps natively, smartwatches sync to vendor clouds by design) and pharmacy/loyalty purchases that imply health status regardless of app choice. Avoidance narrows the surface; it doesn\u2019t zero it.'
            },
            {
              id: 'unsure', text: 'Not sure what my apps do',
              advice: 'Findable in under a minute, per app: does it require an account to use? Does the description mention \u201ccloud\u201d or \u201csync\u201d? Does its privacy policy say data may be shared with third parties? Any yes = cloud-synced; treat accordingly. If the answers matter to you more than the apps, replacing them with local-only equivalents is an afternoon\u2019s project, not a lifestyle change.'
            }
          ]
        }
      ]
    },

    /* --------------------------- SOCIAL EXPOSURE ------------------------- */
    {
      id: 'social',
      name: 'Social Exposure',
      cores: [
        {
          id: 'social_scrutiny',
          text: '...keep my social media profiles from being seen by employers, landlords, or others who judge me.',
          adviceTitle: 'Employers (or others) finding your social media...',
          advice: 'Use discretion, and proactively limit what you share and who you associate with on platforms. Set your social media accounts to private. If possible, choose handles and usernames that don\u2019t include your real name or nicknames.'
        },
        {
          id: 'social_posts_against',
          text: '...prevent my posts and photos from being found and used against me.',
          adviceTitle: 'Having your posts used against you...',
          advice: 'Conduct an audit to see if there are posts, comments, or messages that should be removed. Be conservative with what you choose to share online; if in doubt, go without.'
        },
        {
          id: 'social_being_found',
          text: '...keep my accounts and presence from being discovered by people I\u2019ve cut off or who want to find me.',
          adviceTitle: 'Your accounts being found by people you don\u2019t trust...',
          advice: 'Ideally, abstain from tying your accounts to your true name; only use a pseudonym. Don\u2019t post anything that could provide clues to your real identity: photographs, sharing a unique story about yourself, etc. Avoid posting, lean on lurking.'
        }
      ],
      conditionals: [
        {
          id: 'social_cloning',
          question: 'How exposed is your voice or likeness online?',
          answerType: 'single',
          triggers: [{ coreId: 'social_posts_against', minLevel: 'somewhat' }],
          options: [
            {
              id: 'public_media', text: 'Public videos or audio of me exist',
              advice: 'You\u2019re the prime cloning material: scammers clone voices from short public clips, and public figures\u2019 likenesses have been used in fake endorsements and worse. Reducers: take down the easiest source material where feasible (old YouTube, TikTok archives), establish a family safe-word or verification protocol now (the best defense against voice-clone scams isn\u2019t technical — it\u2019s the question only the real person can answer), and consider publishing an anti-impersonation notice on your official channels so future victims of a clone of you have a reference point.'
            },
            {
              id: 'private_circles', text: 'Only private circles see me',
              advice: 'Lower material volume — the risk vector is narrower: anything shared in \u201cprivate\u201d group chats leaks at the weakest member\u2019s phone, so expect your voice to be roughly semi-public over a long enough timeline. Safe-word protocol still applies; deepfake blackmail has started to target non-public people using synthesized composites of acquaintances\u2019 images.'
            },
            {
              id: 'little_online', text: 'Very little of me is online',
              advice: 'Best position: your scarcity is your shield — the less material exists, the less convincing any clone. Keep it that way: be deliberate about voice-memo apps and video calls you allow to be recorded, and the same safe-word habit costs nothing to adopt preemptively.'
            },
            {
              id: 'not_sure_exposure', text: 'I\u2019m not sure what\u2019s out there',
              advice: 'One search settles it: search your name plus \u201cvideo\u201d and \u201caudio,\u201d check the accounts of former workplaces and hobby groups (volunteer orgs love posting member photos), and ask family what they\u2019ve shared. Whatever you find, the safe-word protocol is the one thing to set up regardless — cloning scams are the most common harmful use of this tech today, and they work by urgency (\u201cI\u2019m in jail, wire money now\u201d) that a verification question breaks instantly.'
            }
          ]
        }
      ]
    }
  ];

  /* Steps browser: themed groups for the action-steps modal. Each action
   * below carries a `group` id pointing here. Display order within a
   * group follows authored urgency (now > soon > later). */
  const STEP_GROUPS = [
    { id: 'comms',     name: 'Communications' },
    { id: 'browsing',  name: 'Browsing & Network' },
    { id: 'financial', name: 'Financial' },
    { id: 'accounts',  name: 'Accounts & Devices' },
    { id: 'identity',  name: 'Identity Compartmentalization' },
    { id: 'profile',   name: 'Data Profiling' }
  ];

  /* Action steps catalog. tier is authored urgency ('now'|'soon'|'later');
     the results page surfaces actions whose `serves` categories ran strict
     (now), moderate (soon), or relaxed (later), deduped by id. */
  const ACTIONS = [
    /* ---- now tier ---- */
    {
      id: 'signal', tier: 'now', group: 'comms', serves: ['communications'],
      minTier: 'moderate',
      title: 'Move your messaging to Signal',
      detail: 'End-to-end encrypted by default, free and open source. Neither Signal nor your carrier can read your messages.',
      url: 'https://signal.org/download/'
    },
    {
      id: 'pw-migrate', tier: 'now', group: 'accounts', serves: ['digital', 'financial'],
      title: 'Migrate your logins into a password manager',
      detail: 'Install it, import or save credentials as you sign in, and change passwords opportunistically — prioritizing email, banking, and old reused passwords. It\u2019s a task, not a chore: chip away at it.',
      url: 'https://bitwarden.com/'
    },
    {
      id: 'twofa', tier: 'now', group: 'accounts', serves: ['digital', 'financial'],
      title: 'Turn on two-factor authentication',
      detail: 'Use an authenticator app like 2FAS, or your password manager\u2019s built-in TOTP — not SMS. Start with email, banking, and social accounts.',
      url: 'https://2fas.com/'
    },
    {
      id: 'updates', tier: 'now', group: 'accounts', serves: ['digital', 'physical'],
      title: 'Enable automatic updates everywhere',
      detail: 'Phone, computer, browser. Most attacks ride on known, already-patched holes.',
      url: null
    },
    {
      id: 'screen-lock', tier: 'now', group: 'accounts', serves: ['physical'],
      title: 'Set a strong screen lock',
      detail: 'A 6+ digit PIN or biometrics on every device. It\u2019s the cheapest protection you\u2019ll ever buy.',
      url: null
    },
    {
      id: 'credit-freeze', tier: 'now', group: 'financial', serves: ['financial'],
      title: 'Freeze your credit',
      detail: 'Free with each bureau where available; availability depends on jurisdiction (US: all three bureaus; Canada: only Quebec at present). Blocks new accounts being opened in your name.',
      url: null
    },
    {
      id: 'virtual-cards', tier: 'now', group: 'financial', serves: ['financial'],
      title: 'Use virtual cards for online payments',
      detail: 'Single-use or merchant-locked card numbers limit fraud damage. Privacy.com (US residents, SSN required) or HaloCard (international).',
      url: 'https://privacy.com/'
    },
    {
      id: 'bank-alerts', tier: 'now', group: 'financial', serves: ['financial'],
      title: 'Turn on transaction alerts',
      detail: 'Push notifications for every charge. The cheapest fraud detector you will ever have.',
      url: null
    },

    /* ---- soon tier ---- */
    {
      id: 'vpn', tier: 'soon', group: 'browsing', serves: ['government', 'brokers', 'digital'],
      title: 'Use a reputable VPN on untrusted networks',
      detail: 'Mullvad is the pick (accepts cash, audited, no logs). Proton VPN and IVPN are solid alternatives. Skip free VPNs you\u2019ve never heard of.',
      url: 'https://mullvad.net/'
    },
    {
      id: 'aliases', tier: 'soon', group: 'identity', serves: ['brokers', 'social'],
      title: 'Route sign-ups through email aliases',
      detail: 'SimpleLogin gives unlimited aliases on a free tier; Addy.io and DuckDuckGo Email Protection are good alternatives. Burn an alias when spam starts.',
      url: 'https://simplelogin.io/'
    },
    {
      id: 'dns', tier: 'soon', group: 'browsing', serves: ['digital', 'brokers'],
      title: 'Switch to a privacy-respecting DNS',
      detail: 'NextDNS blocks trackers and malware at the network level and shows you what it\u2019s blocking. Quad9 and Control-D are alternatives.',
      url: 'https://nextdns.io/'
    },
    {
      id: 'broker-optout', tier: 'soon', group: 'profile', serves: ['brokers'],
      title: 'Opt out of data broker listings',
      detail: 'Manual opt-outs with the major brokers are free but laborious. Paid services (EasyOptOuts, Incogni) automate it for a few dollars a month — either way, expect re-listings and repeat sweeps.',
      url: null
    },
    {
      id: 'maps', tier: 'soon', group: 'profile', serves: ['digital', 'social'],
      title: 'Replace Google Maps with a private maps app',
      detail: 'CoMaps (the Organic Maps community fork) and Magic Earth work offline and don\u2019t track you. Vela is a newer alternative.',
      url: 'https://comaps.org/'
    },
    {
      id: 'cloud', tier: 'soon', group: 'profile', serves: ['digital', 'health'],
      title: 'Move sensitive files to encrypted cloud storage',
      detail: 'Filen and Proton Drive are both end-to-end encrypted — pick by ecosystem preference (Filen for cheap bulk storage, Proton for the suite integration).',
      url: 'https://filen.io/'
    },
    {
      id: 'health-portal', tier: 'soon', group: 'accounts', serves: ['health'],
      title: 'Harden your health portal accounts',
      detail: 'Unique password, app-based 2FA, and review notification settings. Health portals are identity goldmines and rarely secured well.',
      url: null
    },
    {
      id: 'permissions', tier: 'soon', group: 'accounts', serves: ['digital', 'social'],
      title: 'Audit your app permissions',
      detail: 'Location, microphone, contacts — strip everything an app doesn\u2019t demonstrably need. Repeat quarterly.',
      url: null
    },

    /* ---- later tier ---- */
    {
      id: 'browser', tier: 'later', group: 'browsing', serves: ['digital', 'brokers'],
      title: 'Switch to a privacy-first browser setup',
      detail: 'Firefox with uBlock Origin is the baseline; hardened Brave if you prefer Chromium. Ditch default Chrome.',
      url: 'https://www.mozilla.org/firefox/'
    },
    {
      id: 'search', tier: 'later', group: 'browsing', serves: ['brokers'],
      title: 'Change your default search engine',
      detail: 'DuckDuckGo or Startpage. Small habit change, big tracking reduction.',
      url: 'https://duckduckgo.com/'
    },
    {
      id: 'mobile-os', tier: 'later', group: 'accounts', serves: ['digital', 'government', 'communications'],
      title: 'Consider a privacy-focused mobile OS',
      detail: 'GrapheneOS (Pixel only) is the strongest option; CalyxOS is the gentler middle path. If a degoogled phone isn\u2019t feasible, iOS with lockdown settings is the mainstream ceiling.',
      url: 'https://grapheneos.org/'
    },
    {
      id: 'desktop-os', tier: 'later', group: 'accounts', serves: ['digital', 'brokers'],
      title: 'Try Linux on the desktop',
      detail: 'Linux Mint or Fedora are friendly starting points. Big change — do it when motivated, maybe on a spare machine first.',
      url: null
    },
    {
      id: 'records-request', tier: 'later', group: 'profile', serves: ['health', 'government'],
      title: 'Request your records and see what\u2019s out there',
      detail: 'Access requests (medical records, police checks where law allows) show what institutions hold on you — and what needs correcting.',
      url: null
    }
  ];

  /* Recommended-tools catalog for the tools browser (icons in
     /assets/img/icons/). `group` keys into TOOL_GROUPS. Order inside
     each group = display order (primary pick first, alternatives after). */
  const TOOL_GROUPS = [
    { id: 'communications', name: 'Communications' },
    { id: 'passwords',     name: 'Passwords & 2FA' },
    { id: 'browsers',      name: 'Browsers & Search' },
    { id: 'vpns',          name: 'VPNs & DNS' },
    { id: 'os',            name: 'Alternative OS' },
    { id: 'payments',      name: 'Payments' },
    { id: 'identity',      name: 'Identity & Aliases' },
    { id: 'cloud',         name: 'Cloud Storage/Files' },
    { id: 'maps',          name: 'Maps' }
  ];

  const TOOLS = [
    /* ---- Communications ---- */
    {
      id: 'signal', group: 'communications', name: 'Signal', icon: 'signal-icon.png',
      blurb: 'End-to-end encrypted messaging and calls — the default recommendation.',
      url: 'https://signal.org/download/'
    },
    {
      id: 'protonmail', group: 'communications', name: 'Proton Mail', icon: 'protonmail-icon.svg',
      blurb: 'Encrypted email with a full productivity suite.',
      url: 'https://proton.me/mail/'
    },
    {
      id: 'tuta', group: 'communications', name: 'Tuta', icon: 'tuta-icon.png',
      blurb: 'Encrypted email with unlimited aliases on paid plans.',
      url: 'https://tuta.com/'
    },

    /* ---- Passwords & 2FA ---- */
    {
      id: 'bitwarden', group: 'passwords', name: 'Bitwarden', icon: 'bitwarden-pass-icon.png',
      blurb: 'Open-source password manager with free cross-device sync.',
      url: 'https://bitwarden.com/'
    },
    {
      id: 'twofas', group: 'passwords', name: '2FAS', icon: '2fas-icon.png',
      blurb: 'Free, simple authenticator app for two-factor codes.',
      url: 'https://2fas.com/'
    },
    {
      id: 'bwauth', group: 'passwords', name: 'Bitwarden Authenticator', icon: 'bitwarden-auth-icon.png',
      blurb: 'TOTP codes from the Bitwarden ecosystem, if you already live there.',
      url: 'https://bitwarden.com/download/#bitwarden-authenticator'
    },

    /* ---- Browsers & Search ---- */
    {
      id: 'firefox', group: 'browsers', name: 'Firefox', icon: 'firefox-icon.png',
      blurb: 'Pair with uBlock Origin for the strongest mainstream browser privacy.',
      url: 'https://www.mozilla.org/firefox/'
    },
    {
      id: 'brave', group: 'browsers', name: 'Brave', icon: 'brave-icon.png',
      blurb: 'Chromium-based alternative with built-in blocking, if you prefer that engine.',
      url: 'https://brave.com/'
    },
    {
      id: 'tor', group: 'browsers', name: 'Tor Browser', icon: 'tor-icon.png',
      blurb: 'Anonymized browsing for when privacy must not depend on trust at all.',
      url: 'https://www.torproject.org/download/'
    },
    {
      id: 'ddg', group: 'browsers', name: 'DuckDuckGo', icon: 'duckduckgo-icon.png',
      blurb: 'Search that doesn\u2019t profile you; Startpage is a solid alternative.',
      url: 'https://duckduckgo.com/'
    },

    /* ---- VPNs & DNS ---- */
    {
      id: 'mullvad', group: 'vpns', name: 'Mullvad VPN', icon: 'mullvad-icon.png',
      blurb: 'Audited, no-log VPN that accepts cash — the pick for untrusted networks.',
      url: 'https://mullvad.net/'
    },
    {
      id: 'nextdns', group: 'vpns', name: 'NextDNS', icon: 'nextdns-icon.png',
      blurb: 'Blocks trackers and malware at the network level, with visible logs.',
      url: 'https://nextdns.io/'
    },
    {
      id: 'controld', group: 'vpns', name: 'Control D', icon: 'controld-icon.png',
      blurb: 'Resolver alternative to NextDNS with strong filtering options.',
      url: 'https://controld.com/'
    },

    /* ---- Alternative OS ---- */
    {
      id: 'grapheneos', group: 'os', name: 'GrapheneOS', icon: 'grapheneos-icon.png',
      blurb: 'Hardened Android for Pixel phones — the strongest mobile option.',
      url: 'https://grapheneos.org/'
    },

    /* ---- Payments ---- */
    {
      id: 'privacycom', group: 'payments', name: 'Privacy.com', icon: 'privacycom-icon.png',
      blurb: 'Virtual, merchant-locked cards that cap fraud damage (US, SSN required).',
      url: 'https://privacy.com/'
    },
    {
      id: 'halocard', group: 'payments', name: 'HaloCard', icon: 'halocard-icon.png',
      blurb: 'Virtual cards for international users.',
      url: 'https://halocard.co/'
    },

    /* ---- Identity & Aliases ---- */
    {
      id: 'simplelogin', group: 'identity', name: 'SimpleLogin', icon: 'simplelogin-icon.png',
      blurb: 'Unlimited email aliases on a free tier; burn one when spam starts.',
      url: 'https://simplelogin.io/'
    },
    {
      id: 'addyio', group: 'identity', name: 'Addy.io', icon: 'addyio-icon.png',
      blurb: 'Email aliasing with a generous free tier; SimpleLogin\u2019s closest alternative.',
      url: 'https://addy.io/'
    },
    {
      id: 'mysudo', group: 'identity', name: 'MySudo', icon: 'mysudo-icon.png',
      blurb: 'Aliases for phone numbers, email, and more — a full identity firewall.',
      url: 'https://mysudo.com/'
    },

    /* ---- Cloud Storage/Files ---- */
    {
      id: 'filen', group: 'cloud', name: 'Filen', icon: 'filen-icon.png',
      blurb: 'End-to-end encrypted cloud storage, cheap for bulk space.',
      url: 'https://filen.io/'
    },

    /* ---- Maps ---- */
    {
      id: 'comaps', group: 'maps', name: 'CoMaps', icon: 'comaps-icon.png',
      blurb: 'Offline-first maps with no tracking — the Organic Maps community fork.',
      url: 'https://comaps.org/'
    },
    {
      id: 'magicearth', group: 'maps', name: 'Magic Earth', icon: 'magicearth-icon.png',
      blurb: 'Turn-by-turn maps that don\u2019t build a profile of where you go.',
      url: 'https://www.magicearth.com/'
    },
    {
      id: 'vela', group: 'maps', name: 'Vela', icon: 'vela-icon.svg',
      blurb: 'Newer privacy-focused maps option.',
      url: 'https://velamaps.org/'
    }
  ];

  return {
    ANSWER_LABELS,
    POINTS,
    SCREEN,
    CATEGORIES,
    ACTIONS,
    TOOLS,
    TOOL_GROUPS,
    STEP_GROUPS
  };

})();
