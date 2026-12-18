import { getDomains } from '../../scripts/core/domains.js'

// Entries that change once the iPhone app is live; the pre-render (no config.js) always gets today's text
const APP_LIVE = Boolean(getDomains().app_store_url)
// Set only with APP_LIVE: both the iPhone and the Android app are live
const BOTH_LIVE = Boolean(getDomains().google_play_url)

const OFFLINE = 'Yes, on every plan. Once you have opened WhatsNextAction online — in the browser or as the installed app — it also opens without a network connection. Offline, Quick Add and your Inbox keep working; other pages show that they load when you\'re back online. Each item you capture appears at the top of your Inbox marked "Waiting to sync" and is sent to your account automatically when the connection returns while WhatsNextAction is open (if it is closed, the next time you open it). On Free you capture text; on Pro and Team you can also attach photos, voice memos and files — up to 50 MB of waiting files per device, and a file that doesn\'t fit stays in the bar so you can attach it when you\'re back online. If the server can\'t save an item, it is marked "Couldn\'t sync" with Retry and Discard. Waiting items are kept on this device only, and logging out deletes them — you are asked first.'

const SHARE_ANDROID = 'In any app — your browser, Photos, WhatsApp, Files — tap Share and choose WNA. A short Add to Inbox form opens already filled in: the shared title or first line becomes the title, and the rest of the text and the link go to the description. Edit anything you like, then tap Add to Inbox and you are taken back to the app you shared from. It works offline too — the item is saved on your device and sent when you\'re back online. If you aren\'t signed in, sign in first and the form opens with what you shared. On Free you share text and links; on Pro and Team you can also share photos and files, within your plan\'s attachment limits.'

export const faq = [
  // --- Account & Authentication ---
  {
    question: 'How do I create an account?',
    answer:
      'Tap "Start Free" on the landing page. Enter your email address, choose a password (at least 8 characters with at least one letter, one digit, and one symbol), and confirm it. A verification email will be sent to your address — click the link to verify your account. Once verified, you are automatically logged in and taken to your Dashboard. You can also sign up with Google or Apple using the "Sign up with Google" or "Sign up with Apple" button.',
  },
  {
    question: 'How do I log in?',
    answer:
      'Tap "Sign In" on the landing page and enter your email and password. On success you are redirected to your Dashboard. You can also use the "Sign in with Google" or "Sign in with Apple" button to sign in with your Google account or Apple ID. If you have forgotten your password, use the "Forgot your password?" link to reset it.',
  },
  {
    question: 'Can I sign in with Google or Apple?',
    answer:
      'Yes. The Sign Up dialog has "Sign up with Google" and "Sign up with Apple" buttons, and the Sign In dialog has "Sign in with Google" and "Sign in with Apple" buttons. Choose your Google account or Apple ID, and if it is your first time you are signed up automatically — no separate password needed. If you already have an account with the same email, signing in with Google or Apple links to it. If you choose Apple\'s Hide My Email, Apple gives us a private relay address instead of your email, so you get a separate account. If you stop using Sign in with Apple for WhatsNextAction in your Apple ID settings, the sessions you opened with Apple are signed out; your account stays. You can still use email and password at any time.',
  },
  {
    question: 'How do I reset my password?',
    answer:
      'On the login screen, tap "Forgot your password? Reset it." and enter your email address. Then open the reset link we email you — it opens a form where you set a new password. Once it is saved, sign in with your new password. This also lets you add a password to an account you created with Google or Apple.',
  },
  {
    question: 'How do I change my password?',
    answer:
      'Go to Settings and find the Account section. Tap "Change Password." You will need to enter your current password and then type and confirm your new password. All other sessions are automatically revoked when you change your password.',
  },
  {
    question: 'How do I log out?',
    answer:
      'Open Settings — click your name at the bottom of the sidebar — and choose Log out at the end of the settings list. You can also end your current session under Settings → Sessions. A confirmation dialog will appear before you are signed out; if items you captured offline haven\'t synced yet, it tells you how many, and logging out deletes them from this device. Logging out in one tab logs you out of all open tabs automatically.',
  },
  {
    question: 'What are sessions and how do I manage them?',
    answer:
      'Each device or browser you log in from creates a session. Go to Settings to see all your active sessions, including how each one signed in (email, Google or Apple), the device name, IP address, and last activity time. You can end any individual session remotely, or use "End All Other Sessions" to revoke every session except the one you are currently using. An ended device is signed out within a few minutes. A session you stop using expires on its own 7 to 14 days after its last use and no longer appears in the list.',
  },

  {
    question: 'I didn\'t get the verification email. What do I do?',
    answer:
      'Check your spam or junk folder first. If it\'s not there, use the "Resend Verification Email" button on the verification screen — you can resend every 60 seconds. The app will automatically detect when you verify from any browser or device and log you in. If you still have trouble, contact support@whatsnextaction.com. An account that is not verified within 30 days is deleted; you can then sign up again with the same email address.',
  },

  // --- Methodology ---
  {
    question: 'What methodology does WhatsNextAction use?',
    answer:
      'WhatsNextAction is built on a five-step productivity system: Capture everything that has your attention, Clarify what each item means and what action it requires, Organize the results into the right categories, Reflect on your system regularly, and Engage with confidence knowing nothing is slipping through the cracks. This approach helps you achieve stress-free productivity.',
  },
  {
    question: "What's the difference between a project and an action?",
    answer:
      'An action is a single, concrete, physical step you can take — for example, "Call the dentist to schedule an appointment." A project is any outcome that requires more than one action step to complete — for example, "Plan birthday party." Every active project must always have at least one next action. When you complete a project\'s next action, the next item in the backlog automatically promotes to become the new next action.',
  },
  {
    question: 'What are project templates?',
    answer:
      'A project template is a reusable plan for a project you repeat, like a trip or a month-end close. Open any project that is not in the Trash, shared projects included, and choose Save as template from its More menu (⋯). The template keeps the titles and descriptions of the project\'s actions. Find your templates under Projects → Templates, where you can rename them and add, edit, reorder or delete actions. From a template, New project starts a fresh project: the first action becomes the Next Action and the rest go to the backlog. Add to project appends the actions to the end of an active project\'s backlog and leaves its Next Action as it is; on a shared project they land unassigned. Templates are personal and never shared. Free keeps up to 3 templates, Pro and Team unlimited. If you downgrade, you keep every template.',
  },
  {
    question: 'What is the difference between Next Actions and Today?',
    answer:
      'Next Actions is your full list of ready-to-do actions — things you could work on right now. Today is a focused subset of actions you have specifically chosen to work on today. Think of Next Actions as your complete menu and Today as what you have put on your plate for the day.',
  },
  {
    question: 'What is the Weekly Review?',
    answer:
      'The Weekly Review is a cornerstone of effective productivity. It is a routine where you step back and review your entire system to make sure it is complete and current. WhatsNextAction guides you through six steps: empty your Inbox, review Next Actions, review Waiting For items, review Projects, review Someday/Maybe, and review your Calendar. When one of your Horizons of Focus is due, a seventh step, Review horizons, is added at the end and names the levels to look at. You can enable it in Settings and even set up a recurring reminder.',
  },
  {
    question: 'What are Horizons of Focus?',
    answer:
      'Horizons of Focus are the higher levels of GTD that sit above your projects and actions, so you can see whether what you do serves what matters to you. Open Horizons in the sidebar to fill in four levels, one item at a time: Areas of focus (the parts of your life and work you keep up, like Health or Finances), Goals (what you want to achieve in the next year or two), Vision (what success looks like three to five years from now) and Purpose & principles (why you do what you do, and the values you live by). Edit an item by clicking it, drag to reorder, and delete it when it no longer applies. You can link each project to one area and one goal when you create it, when you clarify an Inbox item into a project, or later on the project page. The Horizons page shows how many active projects serve each area and goal, flags the ones with none, and tells you how many projects have no area or goal; click a count to list those projects. Each level comes due for review at the start of each month (areas), quarter (goals) or year (vision and purpose), and the Weekly Review then adds a Review horizons step. The Engage page shows one of your vision or purpose items each day as a reminder. On shared projects the area and goal you pick are private to you. Every plan, Free included, has Horizons of Focus, and you can turn them off in Settings → Reflect.',
  },

  // --- Inbox & Clarify ---
  {
    question: 'How do I add a new item?',
    answer:
      'Use the Quick Add button (+) in the top navigation bar to capture something from any page. You can also go to your Inbox and type directly into the input field at the top. Press Enter to save. Everything you capture starts as "stuff" in your Inbox — raw, unprocessed items with no metadata.',
  },
  {
    question: 'What is the Inbox and how does it work?',
    answer:
      'The Inbox is your capture zone for raw, unprocessed items called "stuff." Items in the Inbox intentionally have no tags, due dates, or delegation — they are just titles. The idea is to get things out of your head quickly without worrying about organizing. When you are ready, use the Clarify button to process each item and decide what it means and where it belongs.',
  },
  {
    question: 'What happens during Clarify?',
    answer:
      'Clarify is a guided, step-by-step wizard that helps you process each Inbox item according to proven productivity principles. First you decide whether the item is actionable. If not, you can file it as Reference, park it in Someday/Maybe, or Trash it. If it is actionable, you decide whether it is a single action or a multi-step project. Single actions that take less than two minutes should be done immediately (the two-minute rule). Otherwise, you create an action with optional tags, dates, and a description, or create a project with an outcome definition.',
  },
  {
    question: 'Can I send items to my Inbox by email?',
    answer:
      'Yes, on the Pro and Team plans. Go to Settings and find the "Email to Inbox" section, then generate your unique inbox address. Tap Copy to copy it, then email or forward anything to that address — the subject becomes the item title and the body becomes its description, and it lands in your Inbox as new stuff. Attached files are imported up to your plan\'s limits — any file that doesn\'t fit is listed at the end of the item\'s description, and an email over 25 MB arrives as a note only (subject and sender, without its content). You can pause capture with the toggle, or reset the address (the old one stops working immediately). Daily limits apply: 50 emails per day on Pro and 100 per day on Team. This feature is not available on the Free plan.',
  },
  {
    question: 'Can I capture while offline?',
    answer:
      OFFLINE + (BOTH_LIVE
        ? ' In the iPhone and Android apps everything works offline, not only capture: your lists open from the copy on your phone, and every change you make is sent when you\'re back online.'
        : APP_LIVE ? ' In the iPhone app everything works offline, not only capture: your lists open from the copy on your iPhone, and every change you make is sent when you\'re back online.' : ''),
  },
  {
    question: 'Do my lists update by themselves?',
    answer:
      'Yes, on every plan. While WhatsNextAction is open, changes made somewhere else — in another tab or on another device, by an AI app or the AI assistant, or by a member of a shared project — appear within about a second, without reloading. Rows that arrive, leave or move slide into place and are briefly highlighted, so you can see what changed; your own changes in that tab stay as they are. Text you are typing is never overwritten. If the connection drops, the page catches up as soon as it is back. On a phone, pull down at the top of a list to check right away.',
  },
  {
    question: 'Can I share to WhatsNextAction from other apps?',
    answer:
      BOTH_LIVE
        ? 'Yes. In the WhatsNextAction app for iPhone (App Store) or Android (Google Play), tap Share in any app and choose WhatsNextAction — on Android it is called WNA. A short Add to Inbox form opens already filled in: edit anything you like and tap Add. It works offline too. On Free you share text and links; on Pro and Team you can also share photos and files, within your plan\'s attachment limits. The installed web app on Android offers the same WNA entry.'
      : APP_LIVE
        ? 'Yes. On iPhone, get the WhatsNextAction app from the App Store: in any app tap Share and choose WhatsNextAction — a short Add to Inbox form opens with what you shared, also offline. On Android, with the installed web app: ' + SHARE_ANDROID
        : 'Yes, on Android with the installed app. ' + SHARE_ANDROID + ' Sharing isn\'t available on iPhone/iPad — Safari doesn\'t support it; it will come with the iOS app.',
  },

  // --- Moving & Organizing ---
  {
    question: 'How do I move an item to a different list?',
    answer:
      'Open the item\'s detail page and use the "Move" dropdown in the action bar at the top. It shows all valid destinations for that item. Some destinations require extra information — moving to Calendar asks for a date and time, Waiting For asks who you are waiting on, and Projects asks for an outcome. You can also drag items from any list view directly onto sidebar menu items to move them.',
  },
  {
    question: 'How do I complete an item?',
    answer:
      'In any list view, tap the checkbox next to an item to mark it as complete. You can also tap "Done" on the detail page. Completed items move to the Completed page. If you complete something by mistake, tap "Undo" in the message that appears at the bottom of the screen, or press Cmd/Ctrl+Z on a computer while it shows — the item goes back to its list, in the same place. Once the message is gone, go to the Completed page and uncheck the checkbox — or tap "Undo" on the detail page — to restore it to its original list.',
  },
  {
    question: 'Can I reorder my lists?',
    answer:
      'Yes. You can drag and drop items to reorder them in the Inbox, Next Actions, Today, Waiting For, Someday/Maybe, Projects, and project action lists. On touch devices, press and hold an item briefly to start dragging. Your custom order is saved automatically.',
  },
  {
    question: 'What is Someday/Maybe?',
    answer:
      'Someday/Maybe is where you park ideas and possibilities that you are not ready to act on right now but do not want to forget. Stuff, actions, and projects can all live here. During your Weekly Review, scan this list to see if anything should be activated. Use the "Activate" button to move an item back to its original bucket when you are ready to act on it. A project in Someday/Maybe can\'t be completed — activate it first.',
  },
  {
    question: 'What is the Waiting For list?',
    answer:
      'Waiting For tracks actions you have delegated or are waiting on someone else to complete. Each item records who or what you are waiting for and how long you have been waiting. When the item comes back to you, use the "Got it" button to move it to your Next Actions list, or mark it as done if it has been completed.',
  },
  {
    question: 'How do I search?',
    answer:
      'Click the search icon in the top navigation bar and type at least 2 characters. The best matches appear below the field — click one to open it. Press Enter or click "See all" to open the Search page with the full list, where you can narrow the results to Inbox, Actions, Projects, Recurring or Reference. You can also press Cmd/Ctrl+K to open the command palette, where search results appear as you type. On a phone, tap the search icon to open the Search page. Search looks in titles, descriptions, project outcomes and Reference file names, ignoring upper/lower case and accents. It covers your Inbox, actions in every list including Someday/Maybe, projects, recurring actions, Reference files on both the Local and Google Drive sides, and completed items, which are marked "Completed". Items in Trash and archived items are not searched. On shared projects, you find the project and every action in it, whether or not it is assigned to you.',
  },

  // --- Calendar & Dates ---
  {
    question: 'Can I set due dates and deferred dates?',
    answer:
      'Yes. On any action\'s detail page, expand the Dates section. You can set a due date with an optional time for hard deadlines. You can also defer an action with either "Scheduled for" (a specific date, time, and duration that appears on your Calendar) or "Start after" (a tickler date that hides the action until that day, then surfaces it in Next Actions). An action also appears in Today on its due day, even while its start-after date is still ahead. Note: scheduled dates and due dates are mutually exclusive — setting one clears the other. Start-after dates and due dates can coexist.',
  },
  {
    question: 'How does the Calendar work?',
    answer:
      'The Calendar shows your time-specific actions and commitments — your "hard landscape". It offers Day, Week, Month, Year, and Recurring views. In Day and Week views, scheduled actions appear as time blocks based on their start time and duration. You can click an empty time slot to create a new action, drag items to reschedule them, and switch to the Recurring view to manage repeating action templates. Calendar settings (week start day, time format, business hours) are configurable in Settings.',
  },
  {
    question: 'How do reminders work?',
    answer:
      'A reminder tells you about a scheduled action before it happens — only actions with a "Scheduled for" date can have them, on every plan. On an action with a time, choose how long before: at start time, 5 to 45 minutes, 1 or 2 hours, 1 or 2 days, or 1 week before. On an all-day action, choose the day — on the day, the day before, 2 days or 1 week before — and the time of day. Each reminder comes as a Notification or by Email, and an action can have up to 5. Add, change or remove them in the Reminders row under Scheduled in the action\'s Dates section, or while you schedule it in Clarify or the Schedule dialog. To get a reminder on every action you schedule, set a default in Settings → Calendar — one for actions with a time, one for all-day actions; both are off until you set them, and you can change or remove the default on each action. A recurring action passes its reminders to every new occurrence. On a shared project only the action\'s assignee gets its reminders. A reminder whose moment has already passed is not sent. A Notification reaches only the devices where you turned notifications on — see "How do I get notifications on my computer or phone?"; without one it appears only under the bell. Every reminder also appears under the bell. After 50 reminder emails in a day, the rest of that day\'s reminders come to the bell and your devices instead of by email.',
  },
  {
    question: 'How does Google Calendar sync work?',
    answer:
      'On the Pro and Team plans you can sync your scheduled actions with Google Calendar in both directions. Go to Settings → Calendar Sync and click Connect Google Calendar. After you approve access, WhatsNextAction offers to create its own WhatsNextAction calendar in your Google account, or you can pick one of your existing calendars. Scheduled actions in Next Actions, Today, Calendar and Waiting For sync with their title, description, date and time — change them on either side and the other follows. Deleting an event in Google moves its action to Trash; completing or trashing an action removes its event. In the WhatsNextAction calendar, events you create in Google become scheduled actions. Due dates, start-after dates and your other Google events are not synced. Use Sync now to sync right away, or Disconnect to stop — events already in Google stay there.',
  },
  {
    question: 'What are recurring actions?',
    answer:
      'Recurring actions let you create templates that automatically spawn action instances on a schedule. You can set the frequency (daily, weekly, monthly, or yearly), choose specific days, set a time and duration, and define an end condition (never, after N occurrences, or until a date). Access recurring templates from the Calendar page\'s Recurring view. This feature is available on the Pro and Team plans.',
  },

  // --- Tags & Filtering ---
  {
    question: 'What are context tags and how do I use them?',
    answer:
      'Context tags help you filter your actions by where you are or what resources you have available. Common examples include @computer, @office, @home, @calls, and @anywhere. You can also use energy levels (energy:high, energy:low) or time estimates (min:5, min:30). Add tags to any action or project from its detail page. Use the per-page tag filter icon to filter a single list, or set a global Context Filter in the sidebar to filter all lists at once.',
  },
  {
    question: 'Can I customize my tag presets?',
    answer:
      'Yes. Go to Settings → Application and find Quick-add tags under Lists. Tap Edit to add, remove or reorder the tags that appear as quick-add buttons when tagging items. The defaults are @computer, @office, @home, @calls, @anywhere, energy:high, energy:low, min:5, and min:30.',
  },

  // --- Detail Pages, Comments & Attachments ---
  {
    question: 'How do I edit an item\'s title or description?',
    answer:
      'Tap the title text in any list view to edit it inline — press Enter or tap outside to save, or press Escape to cancel. On the detail page, tap the title or description area to start editing. The title field auto-resizes as you type. Changes are saved when you finish editing.',
  },
  {
    question: 'Can I add comments to items?',
    answer:
      'Yes. Every action, project, and stuff item has a Comments section on its detail page. Tap "Add a comment..." to open the text area, type your note (up to 2000 characters), and tap Save. Comments are shown newest-first with your avatar and a relative timestamp. Each item supports up to 50 comments. Comments cannot be edited or deleted after posting.',
  },
  {
    question: 'Can I attach files to items?',
    answer:
      'Yes. Actions, projects, and stuff items each support up to 10 file attachments. The maximum file size depends on your plan: 5 MB on Free, 20 MB on Pro, and 50 MB on Team. On the detail page, click the upload area or drag and drop files onto it. Upload progress is shown in real time. Attached images and PDFs can be previewed directly in the app. You can also download or delete any attachment.',
  },

  // --- Reference & Files ---
  {
    question: 'How does the Reference file manager work?',
    answer:
      'Reference is your non-actionable file storage — the Reference bucket. It works like a file manager with folders, file uploads, search, and a separate trash. Once you connect Google Drive in Settings → Storage, a Local | Google Drive switch appears at the top of Reference: Local is your WhatsNextAction storage, Google Drive is the WNA/reference folder in your own Drive. Each side has its own folders, files, attachments and trash, and search looks only in the side you have selected. On Local, uploading and organizing files requires a Pro or Team plan — Free accounts can view and download. On the Google Drive side every plan, Free included, can upload and organize files. To move a file or folder to the other side, open its menu and choose Move to Google Drive or Move to Local (on Free, files and folders can only be moved to Google Drive). Local files count toward your storage quota, shown in the toolbar, and are limited to 20 MB per file on Pro and 50 MB on Team; files on the Google Drive side use your Drive space instead and don\'t count toward either limit. You can create folders, upload files by clicking or dragging, rename and move items, and preview images, PDFs, and text files in the browser. Stuff items clarified as "Reference" are automatically saved here as text notes.',
  },
  {
    question: 'Can I keep my files in my Google Drive?',
    answer:
      'Yes, on every plan. In Settings → Storage, click Connect Google Drive and approve access. WhatsNextAction works only in its own WNA folder in your Drive and sees only the files it created there. A Local | Google Drive switch then appears on the Reference page: files and folders you add on the Google Drive side are stored in your Drive and don\'t count toward your WhatsNextAction storage. Under "Save attachments to" you choose whether new attachments on your items go to Local or Google Drive (attachments on shared projects always stay in WhatsNextAction). If you disconnect, your files stay in your Drive and are still listed in Reference, but you need to reconnect to open or change them.',
  },

  // --- Trash & Recovery ---
  {
    question: 'How do I recover deleted items?',
    answer:
      'When you delete an item, it moves to the Trash right away, without asking first, instead of being permanently removed. To bring it back at once, tap "Undo" in the message that appears at the bottom of the screen, or press Cmd/Ctrl+Z on a computer while it shows. Later, visit the Trash page to restore individual items back to their original list. If you want to permanently remove everything, use the "Empty Trash" button — be careful, this action cannot be undone. The Reference file manager has its own separate trash with the same restore and permanent delete options.',
  },

  // --- Team & Collaboration ---
  {
    question: 'What is the Team plan and how does collaboration work?',
    answer:
      'The Team plan unlocks collaboration with other people. It is built on three things: connections (peer relationships with other WhatsNextAction users), delegation (handing an action to a connection), and shared projects (working a project together with assigned roles). Connecting, delegating, and sharing all require the Team plan, but anyone — including Free and Pro users — can receive and accept a connection invitation, and free-text "Waiting for…" delegation works on every plan.',
  },
  {
    question: 'How do connections work?',
    answer:
      'Connections are peer relationships between WhatsNextAction users. Open the Connections page from the sidebar and invite someone by email (Team plan). They receive an invitation they can accept or decline — receiving and declining invitations is available on every plan. Once connected, you can delegate actions to each other and share projects, and you see each other\'s name and picture next to the email — search the Connections list and the connection pickers by name or email. Either side can remove the connection at any time: actions already delegated stay open, and in projects you share, whoever doesn\'t own the project loses access. After that, neither of you can delegate to or share with the other until you connect again. If you leave the Team plan, you keep your connections, but accepting or sending invitations, delegating and sharing need Team again.',
  },
  {
    question: 'How do I delegate an action to someone?',
    answer:
      'On the Team plan, you can hand an action to one of your connections — from the Clarify wizard ("Delegate It"), from an action\'s detail page by moving it to Waiting For, from the Move dropdown, or when adding a Waiting For item using the connection picker. The action moves to your Waiting For list, and a copy lands in your connection\'s Inbox with a "From:" chip. When they complete it, a "Done." comment is posted back to your action and it automatically returns to your Next Actions (or Calendar if it was scheduled). On any plan you can still track free-text "Waiting for…" items without a connection.',
  },
  {
    question: 'What are shared projects?',
    answer:
      'On the Team plan, a project owner taps "Share" on the project page (in its ⋯ menu when the buttons don\'t fit) to share a project with their connections. Each member gets a role: Owner, Write, or Read-only. Shared members see the project backlog, action titles and descriptions, attachments, who is assigned to what, who completed what, and comments. Tags always stay private to each person, even on a shared project. Anyone — including read-only members — can comment. Once someone assigns an action to themselves, only they can complete, move or trash it; read-only members can comment only. Actions you complete or trash on a shared project appear in your own Completed and Trash, and shared projects and their actions can\'t be moved to Someday/Maybe. Members can leave a shared project, and the owner can remove members; if everyone but the owner leaves, the project reverts to a personal project. If the owner deletes their account, the shared project is deleted for every member.',
  },

  // --- Account & Security ---
  {
    question: 'Is my data secure?',
    answer:
      'Your account is protected by password requirements (minimum 8 characters with letters, digits, and symbols) and token-based authentication. Sessions are tracked per device — you can review, revoke, or end them from Settings at any time. Logging out in one browser tab instantly logs you out of all other open tabs. Changing your password automatically ends all other sessions. If you use the AI assistant, your requests are processed by AI models at Scaleway in France (EU), are not passed on to the models\' makers and are not used to train AI models.',
  },
  {
    question: 'Can I use WhatsNextAction with Claude, ChatGPT or another AI?',
    answer:
      'Yes, on every plan. In ChatGPT, install WhatsNextAction from the ChatGPT app directory, then sign in and tap Allow access. In Claude or another AI app that supports MCP, copy the address in Settings → AI Apps, add it as a connector, sign in and tap Allow access. The AI app then works with your lists on your instructions, with the same limits as the app. On shared projects it acts with your rights: if you have Read-only access, so does the AI app. For step-by-step setup in Claude or ChatGPT, see Help → Connect Your Own AI.',
  },
  {
    question: 'How do I disconnect an AI app?',
    answer:
      'Open Settings → AI Apps and tap the X next to the app, then confirm with Remove. The app loses access within a few minutes. To use it again, connect it again from the AI app.',
  },

  // --- AI Assistant ---
  {
    question: 'What is the AI assistant?',
    answer:
      'The AI assistant is built into WhatsNextAction and does work in your account at your instruction, on every plan — no separate AI app needed. Click the AI button (the sparkles) in the top bar and type a request, such as "sort out Today" or "create a project Moving with 5 steps" — or, on a computer, press Cmd/Ctrl+K, type it and choose Tell AI what to do. It sees the page you are on, so "sort this" on a list or "move to tomorrow" on an action is enough. It works with your lists with the same rules and plan limits as the app and acts with your rights — on a Read-only shared project, it can only read. Under each reply it lists the changes it made, and it asks before moving anything to Trash or acting on other people. It replies in the language you write in and never renames your items unless you ask. It can make mistakes, so check its changes. It needs a connection and doesn\'t take photos, voice memos or files.',
  },
  {
    question: 'How do AI credits work?',
    answer:
      'Every request you give the AI assistant uses credits. Each message you send in the conversation is a request; the questions the assistant asks you along the way are free. How many credits a request uses depends on the model you choose in Settings → AI Assistant, where you also see your balance and about how many requests it covers; the credits per model can change for future requests. Every plan gets monthly credits — 1,000 on Free, 10,000 on Pro and 20,000 on Team — refilled on the 1st of each month (UTC); unused monthly credits don\'t carry over. If you change plans, the new plan\'s monthly credits apply right away. Monthly credits are used first, then credits from packs you bought, which stay valid for 12 months. A request that finishes uses its credits. A request that ends early — you press Stop, an error occurs, or a question it asked you goes unanswered — uses credits only if it had already changed something. The assistant tells you when you are running low and when you are out.',
  },
  {
    question: 'Can I buy more AI credits?',
    answer:
      'Yes, in one-time credit packs, on every plan. Open Settings → AI Assistant and tap Buy (or Buy credits when the assistant tells you that you are running low or out), pick a pack, enter your billing address and tap Pay to continue to our payment provider\'s secure checkout. Prices are in EUR and include VAT, and an invoice is emailed to you. Packs don\'t renew; their credits are used after your monthly credits and stay valid for 12 months. Within 14 days of purchase you can withdraw from a pack and get a full refund as long as none of its credits have been used — email info@whatsnextaction.com (see the Terms of Service). Unused credits end when you delete your account. Credits you buy in the iPhone app are sold by Apple at App Store prices and add to the same balance, as do credits you buy in the Android app, sold by Google at Google Play prices.',
  },
  {
    question: 'What does the AI assistant remember about me?',
    answer:
      'Two things. Its memory: notes the assistant writes itself about how you work, such as "work tasks get @work", so you don\'t have to repeat yourself. Open Settings → AI Assistant and tap View next to Memory to read, edit or clear them; memory holds up to 10,000 characters, and when it is full the assistant shortens it itself, at no cost. And your conversation: your one open conversation is kept so you can pick up where you left off, until you start a new one (⋯ → New conversation) or after 30 days without activity. Starting a new conversation deletes the old one but keeps the memory. Both are deleted with your account.',
  },

  // --- Plans & Limits ---
  {
    question: 'What plans are available?',
    answer:
      'WhatsNextAction offers three plans: Free, Pro, and Team. The Free plan lets you get started with up to 7 active projects, 10 distinct context tags, and 50 MB of file storage (reference files are view-only, except on the Google Drive side of Reference, where Free can upload and organize files too). The Pro plan is for serious users — unlimited projects and tags, recurring actions, reference file uploads, email-to-inbox capture, and 250 MB of storage. The Team plan adds collaboration: connections, delegation, and shared projects, plus 1 GB of storage per user. Actions and inbox items are unlimited on every plan, including Free. Every plan also includes the AI assistant with monthly AI credits (more on Pro and Team) and optional credit packs, connecting your own AI app such as Claude or ChatGPT, Horizons of Focus and project brainstorming. Visit the Pricing page for current prices (in EUR, VAT included) and yearly discounts. You can also buy Pro or Team in the iPhone app through the App Store, billed by Apple at App Store prices, or in the Android app through Google Play, billed by Google at Google Play prices. One subscription works on the web and in every app.',
  },
  {
    question: 'What are the limits on each plan?',
    answer:
      'Active projects: 7 on Free, unlimited on Pro and Team. Distinct context tags: 10 on Free, unlimited on Pro and Team. Recurring actions: not available on Free, included on Pro and Team. File storage: 50 MB on Free, 250 MB on Pro, and 1 GB per user on Team. Maximum attachment size: 5 MB on Free, 20 MB on Pro, and 50 MB on Team. Ideas in a project brainstorm: 50 on Free, up to 1000 on Pro and Team, each up to 500 characters. Project templates: 3 on Free, unlimited on Pro and Team. AI assistant credits each month: 1,000 on Free, 10,000 on Pro and 20,000 on Team, and you can buy more in credit packs. Actions and inbox items are unlimited on every plan, including Free.',
  },
  {
    question: 'What are the limits on attachments and comments?',
    answer:
      'Each item (action, project, or stuff) supports up to 10 file attachments; the maximum file size is 5 MB on Free, 20 MB on Pro, and 50 MB on Team. Comments are limited to 50 per item, with each comment up to 2000 characters. The attachment count, comment count, and comment length apply across all plans.',
  },

  {
    question: 'How do I upgrade to Pro or Team?',
    answer:
      'Go to Settings → Plan and tap Upgrade (the Pricing page and upgrade prompts lead to the same place). Choose Pro or Team and a monthly or yearly billing cycle, enter your billing address (the country determines the VAT on your invoice), agree to the Terms of Service (buyers in the EU tick the checkbox), and tap Subscribe and pay. You enter your card on our payment provider\'s secure checkout page — we never see or store your full card number; only the card brand and last 4 digits appear on your invoice. As soon as the payment is confirmed, your new plan is active. Prices are in EUR and include VAT.',
  },
  {
    question: 'How do I cancel my subscription?',
    answer:
      'Go to Settings → Plan and tap Cancel subscription. Automatic renewal stops, and you keep your paid plan until the date shown ("Access until …"). After that your account returns to the Free plan — nothing is deleted, but Free plan limits apply again. You can subscribe again at any time. Cancelling does not refund the current period. Within 14 days of purchase, EU consumers can instead withdraw and get a full refund by emailing info@whatsnextaction.com — see the Terms of Service. A subscription bought in the iPhone app is cancelled in your Apple account instead (on iPhone: Settings → your name → Subscriptions). Deleting your account does not cancel it. A subscription bought in the Android app is cancelled in Google Play (Play Store → your profile → Payments & subscriptions → Subscriptions); deleting your account cancels it too, with no refund for the rest of the period.',
  },
  {
    question: 'Can I switch between plans or billing cycles?',
    answer:
      'Not directly. To move between Pro and Team or between monthly and yearly billing, cancel your current subscription, and once it has ended, subscribe to the new plan from Settings. A subscription bought in the iPhone app switches between Pro and Team, or monthly and yearly, in your Apple account settings. A subscription bought in the Android app switches in the app (Settings → Plan → Change plan): a switch to Team starts at once, with the unused part of your current plan credited by Google; any other switch takes effect at the next renewal.',
  },
  {
    question: 'Where can I find my invoices?',
    answer:
      'An invoice is emailed to you for every payment, including each renewal and each AI credit pack. You can also open Settings → Plan → Billing history to see all your payments, refunds, invoices, and credit notes, view any document, and download it as a PDF. Credit pack payments are listed there as AI credits. Purchases in the iPhone app have no WhatsNextAction invoice: Apple\'s receipt is in your Apple account\'s Purchase History, and Billing history lists them as App Store. Purchases in the Android app have no WhatsNextAction invoice either: Google\'s receipt is in Google Play → Payments & subscriptions → Budget & history, and Billing history lists them as Google Play.',
  },
  {
    question: 'What happens if a renewal payment fails?',
    answer:
      'You receive a payment notice by email and in the app, and your plan stays active until the end of the current billing period while the payment provider retries the charge. If the payment still does not go through, your account returns to the Free plan at the end of the period. Your data is kept, and you can subscribe again at any time. For a subscription bought in the iPhone app, Apple retries the charge; update your payment method in your Apple account. For a subscription bought in the Android app, Google retries the charge; update your payment method in Google Play. Your access ends at the end of the paid period and comes back as soon as Google collects the payment.',
  },
  {
    question: 'Can I get a refund for an App Store or Google Play purchase?',
    answer:
      'Request it from Apple at reportaproblem.apple.com for purchases made in the iPhone app, or from Google in Google Play for purchases made in the Android app — they are refunded by Apple or Google under their terms, not by us. If Apple or Google approves a refund for a subscription, your paid plan ends at once and your account returns to the Free plan, with your data kept. If it refunds an AI credit pack, the credits that remain from that pack are removed.',
  },

  // --- Appearance & Notifications ---
  {
    question: 'Can I switch to dark mode?',
    answer:
      'Yes. Go to Settings, open Application and choose System, Light or Dark. System follows your operating system\'s preference and updates live when you change it.',
  },
  {
    question: 'How do I set my name and picture?',
    answer:
      'Open Settings → Account — one click on your name in the sidebar takes you there. Add a name and upload a JPG or PNG picture of up to 10 MB; the picture is cropped to a square for you. Without an uploaded picture your Gravatar shows (from gravatar.com, for the same email), else a colored circle with your initials. Your name and picture are shown to your connections and to the members of projects you share, with your email still visible next to the name.',
  },
  {
    question: 'How do I manage notifications?',
    answer:
      'Go to Settings and find the Notifications section. Each event has its own row with '
      + (BOTH_LIVE
        ? 'three switches: Email; Web, for notifications in your browsers (every browser where you turned them on); and Mobile, for notifications in the iPhone and Android apps (every phone where you turned them on)'
        : APP_LIVE
        ? 'three switches: Email; Web, for notifications in your browsers (every browser where you turned them on); and Mobile, for notifications in the iPhone app (every iPhone where you turned them on)'
        : 'two switches: Email, and Web for notifications on your devices (it applies to every device where you turned notifications on)')
      + '. Everything is on by default. The Email notifications switch at the top stops every email in the list at once. The Web notifications on this device switch turns notifications on or off for the browser you are using; your other devices keep theirs. Every plan sees the daily digest, project-needs-a-next-action alerts, connection invitations and Announcements (email only); the Team plan also gets the Delegation and Shared projects groups and replies to your connection invitations. The bell in the top bar is always on. Security alerts (a new sign-in, a changed password, an added Google or Apple sign-in, a connected AI app) and failed payments cannot be turned off — they always come by email and to every device with notifications on. Verification and password-reset emails, subscription notices and service notices (terms changes, maintenance, security) always come by email. Reminders you set on an action always come — they are not in this list; change or remove them on the action.',
  },
  {
    question: 'How do I get notifications on my computer or phone?',
    answer:
      'Choose Turn on when WhatsNextAction offers notifications after you sign in, then Allow in your browser — or turn on Web notifications on this device in Settings → Notifications at any time. Notifications are set per device: turn them on in each browser where you want them. Signing out stops them on that device, and the next sign-in offers them again. '
      + (BOTH_LIVE
        ? 'In the iPhone app from the App Store or the Android app from Google Play, turn them on when the app offers them after you sign in, or in the app\'s Settings → Notifications. On iPad (iPadOS 16.4 or later) they work only in the Home Screen web app: in Safari tap Share → Add to Home Screen, open WhatsNextAction from your Home Screen and turn them on there.'
        : APP_LIVE
        ? 'In the iPhone app from the App Store, turn them on when the app offers them after you sign in, or in the app\'s Settings → Notifications. On iPad (iPadOS 16.4 or later) they work only in the Home Screen web app: in Safari tap Share → Add to Home Screen, open WhatsNextAction from your Home Screen and turn them on there.'
        : 'On iPhone and iPad (iOS / iPadOS 16.4 or later) they work only in the Home Screen app: in Safari tap Share → Add to Home Screen, open WhatsNextAction from your Home Screen and turn them on there.')
      + ' If you chose Block, allow notifications for this site in your browser\'s site settings, then turn the switch on. In Brave, first turn on "Use Google services for push messaging" in Brave\'s privacy settings. Notifications work in current Chrome, Edge, Firefox and Safari.',
  },
  {
    question: 'What are in-app notifications?',
    answer:
      'In-app notifications appear under the bell icon in the top navigation bar, with a badge showing your unread count. Open it to see your most recent notifications — project-needs-next-action alerts, delegation updates (delegated to you and delegation completed), connection invitations and replies (accepted or declined), shared-project activity (a project shared with you or no longer shared, a member added or removed, your role changed, and a member taking or giving back an action in a project you own), the reminders you set on scheduled actions, and subscription and payment notices. Scroll down to load older ones. Notifications are marked as read automatically once they are fully visible in the open list; click one to jump straight to the related item. In-app notifications are available to every signed-in user and cannot be disabled. The same events can also reach you by email and as notifications on your devices — choose which in Settings → Notifications.',
  },
  {
    question: 'What does "overdue" mean and how are overdue items shown?',
    answer:
      'An item is overdue when its due date has passed, or when a timed scheduled action\'s time slot has already ended. Overdue items are highlighted with a red left border and light red background in all list views. On the Dashboard, overdue items already in your Today section stay there, marked in red; an Overdue section appears first with the other overdue items, oldest deadlines first, and how many there are. The red dot on the Dashboard icon (and on the affected list) in the sidebar and the Overdue page still cover every overdue item. Open the Overdue page from the Overdue section\'s title or "View all" link, or on a computer press G, then O. In the Calendar, overdue items appear in dark red. A "Start after" tickler date never makes an item overdue.',
  },

  // --- Help & Support ---
  {
    question: 'How do I send feedback or contact support?',
    answer:
      'Open Settings → Help & Support. "Contact Support" emails support@whatsnextaction.com and "Report a Bug" emails bug@whatsnextaction.com — both open your email app with the subject pre-filled, so you just describe what you need and send. Not signed in? Use Contact Support at the bottom of the Help page.',
  },

  // --- Account Management ---
  {
    id: 'delete-account',
    question: 'How do I delete my account?',
    answer:
      'You can delete your account in the WhatsNextAction app on iPhone or Android (Settings → Account → Delete account), or on the web without the app: sign in at whatsnextaction.com, open Settings → Account and choose Delete. This permanently removes your account and everything in it — your items, projects, files and settings, including the projects you share with others — within 30 days, including backup copies. A subscription bought on our website or through Google Play is cancelled too; an App Store subscription is cancelled in your Apple account settings. Invoices and payment records are kept for the period required by tax law, as described in the Privacy Policy. This can\'t be undone. If you have any questions before deleting, contact support@whatsnextaction.com.',
  },

  // --- Device & Accessibility ---
  {
    question: 'Can I use WhatsNextAction on my phone?',
    answer:
      BOTH_LIVE
        ? 'Yes. Get the WhatsNextAction app for iPhone from the App Store or for Android from Google Play and sign in with the same account as on the web. Both apps work offline and capture from the Share menu and a lock-screen widget — on iPhone also with Siri and Apple Watch, on Android with app shortcuts, a Quick Settings tile and Wear OS watches. On iPad and computers, WhatsNextAction is a web app that works in any modern browser, and you can install it so it opens like an app: on a Mac (Safari) use File → Add to Dock, and in desktop Chrome or Edge use the install icon in the address bar. The installed web app also opens without a connection, so you can keep capturing into your Inbox offline. Installed the web app on your Android phone before? You can remove it once the app is installed — everything is in your account.'
      : APP_LIVE
        ? 'Yes. On iPhone, get the WhatsNextAction app from the App Store: it works offline, captures from the Share menu, widgets, Siri and Apple Watch, and uses the same account as the web. On iPad, Android and computers, WhatsNextAction is a web app that works in any modern browser, and you can install it so it opens like an app: on Android (Chrome) use ⋮ → Install app or Add to Home screen, on a Mac (Safari) use File → Add to Dock, and in desktop Chrome or Edge use the install icon in the address bar. The installed web app also opens without a connection, so you can keep capturing into your Inbox offline, and on Android it appears in the Share menu of other apps.'
        : 'Yes. WhatsNextAction is a responsive web application that works on any device with a modern browser. On mobile you get a slide-in navigation drawer, bottom action sheets for dropdowns and selects, full-screen modals, and touch-friendly controls. The Quick Add button becomes a floating button in the bottom-right corner. Action buttons are always visible on touch devices without needing to hover. You can also install WhatsNextAction on your home screen so it opens like an app: on Android (Chrome) use ⋮ → Install app or Add to Home screen, on iPhone/iPad (Safari) use Share → Add to Home Screen, on a Mac (Safari) use File → Add to Dock, and in desktop Chrome or Edge use the install icon in the address bar. The installed app also opens without a network connection, so you can keep capturing into your Inbox offline. On Android the installed app also appears in the Share menu of other apps, so you can share into your Inbox from any app.',
  },
  ...(APP_LIVE ? [{
    question: 'Why do my widgets or the app icon badge show old numbers?',
    answer:
      'They update by themselves within a few minutes after a change on the web, on another device or through a connected AI app, as long as notifications are on in the app on that phone. With notifications off, they update when you open the app. '
      + (BOTH_LIVE
        ? 'On iPhone, in Low Power Mode or after you swiped the app away, the update waits until you next open the app; on Android, battery saver can delay it. The app icon badge, showing your overdue actions, is on iPhone only.'
        : 'In Low Power Mode or after you swiped the app away, the update waits until you next open the app. The app icon badge shows your overdue actions.'),
  }] : []),
  {
    question: 'Are there keyboard shortcuts?',
    answer:
      'Yes, on a computer. Press Cmd/Ctrl+K to open the command palette: type to go to a page, run an action on the item you have open, see search results, add what you typed as a new Inbox item, project or next action, or hand it to the AI assistant. In the AI assistant panel, Enter sends and Shift+Enter starts a new line. Press G, then a letter, to go to a page: E Engage, I Inbox, T Today, N Next, C Calendar, W Waiting For, P Projects, S Someday/Maybe, R Reference, D Completed, X Trash, O Overdue, V Weekly Review (when it is on in Settings), H Horizons (when it is on in Settings), and comma for Settings. Press C to add a new item to your Inbox, and ? to see every shortcut. Press Cmd/Ctrl+Z while the Undo message shows to undo your last complete, trash or move. These shortcuts pause while you type in a field or a dialog is open, and are not available on phones. Elsewhere, press Enter to submit forms and save inline edits. Press Escape to cancel editing, close modals, and close dropdowns. In the Clarify wizard, Backspace goes back a step (when you are not typing in an input). In the tag input, arrow keys navigate suggestions and comma commits a tag. On list pages, long-press (touch) or click-and-drag (desktop) to reorder items.',
  },

  // --- Dashboard ---
  {
    question: 'What is the Dashboard / Engage page?',
    answer:
      'The Engage page is your home screen after logging in. It gives you a bird\'s-eye overview: one of your vision or purpose items at the top, a different one each day, when you have Horizons of Focus; an Overdue section for overdue actions not already in Today, your Today actions, a snapshot of Next Actions, your Waiting For items, and nudges when your Inbox needs clarifying, projects are missing a next action, or your Weekly Review is overdue. Click or tap a section\'s title, or its View all link, to open that whole list. No action shows twice: an action in Today is left out of Overdue, and one in Today or Overdue is left out of Next Actions and Waiting For. All sections respect the active Context Filter so you can focus on one context at a time.',
  },
]
