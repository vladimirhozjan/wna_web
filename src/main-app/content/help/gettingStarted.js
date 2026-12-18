import { getDomains } from '../../scripts/core/domains.js'

// The pre-render (no config.js) never shows the iPhone entry
const APP_LIVE = Boolean(getDomains().app_store_url)
const BOTH_LIVE = Boolean(getDomains().google_play_url)

export const gettingStarted = [
  {
    title: 'What is WhatsNextAction?',
    description:
      'WhatsNextAction is built on a simple idea: your mind is for having ideas, not holding them. By capturing everything that has your attention into a trusted external system, clarifying what each item means, and organizing the results into clear categories, you free up mental space to focus and engage with your work.',
  },
  {
    title: 'Creating Your Account',
    description:
      'Tap "Start Free" on the landing page to open the registration dialog. Enter your email, choose a password (at least 8 characters with a letter, a digit, and a symbol), and confirm it. After registering, a verification email is sent to your address — click the link to verify your account. If you don\'t see the email, use the Resend button (available every 60 seconds). The app detects verification automatically — once you click the link in any browser, you\'ll be logged in without returning to the original tab. Prefer one-click sign-up? Use the "Sign up with Google" or "Sign up with Apple" button to create or access your account with your Google account or Apple ID instead (and "Sign in with Google" or "Sign in with Apple" on the Sign In dialog). You can also sign in from the "Sign In" button if you already have an account.',
  },
  {
    title: 'Your First Five Minutes',
    description:
      'Open your Inbox and do a brain dump — type everything on your mind and press Enter after each one. Tasks, ideas, errands, reminders, things you need to buy, calls to make — get it all out. Don\'t think about organizing, just capture. Once you have a handful of items, tap the Clarify button at the top. The app will walk you through each item step by step, helping you decide what it is and where it belongs.',
  },
  {
    title: 'The Five Steps',
    description:
      '1. Capture — Collect everything into your Inbox using Quick Add or the Inbox input. 2. Clarify — Process each item: is it actionable? Is it one step or many? Can you do it in two minutes? 3. Organize — The Clarify wizard places items into Next Actions, Projects, Calendar, Waiting For, Someday/Maybe, or Reference. 4. Reflect — Do a Weekly Review to keep your system current and complete. 5. Engage — Work from your Next Actions and Today lists with confidence that nothing is falling through the cracks.',
  },
  {
    title: 'Understanding Your Dashboard',
    description:
      'After logging in you land on the Engage page — your command center. If you keep Horizons of Focus, one of your vision or purpose items sits at the top as a daily reminder of why you do all this. If anything is overdue that is not already in your Today actions, an Overdue section appears first, listing your oldest deadlines so you can complete, rename, or trash them right there. Below it you see your Today actions, a snapshot of Next Actions, your Waiting For items, and nudges when your Inbox needs clarifying or projects are missing a next action. Use this page to decide what to work on right now.',
  },
  {
    title: 'Navigating the App',
    description:
      'The sidebar (or slide-in drawer on mobile) is your main navigation. Each section maps to a bucket: Next Actions, Today, Inbox, Projects, Calendar, Waiting For, Someday/Maybe, Reference, Review, Horizons, Completed, and Trash. Count badges next to each item show how many items are in that bucket, and a small red dot on an icon means something needs attention — overdue items (on Dashboard, Today, Next Actions, Calendar, and Waiting For), a project without a next action (Projects), or a pending connection request (Connections). The Context Filter at the top of the sidebar lets you focus all lists on a single context like @office or @home.',
  },
  {
    title: 'Quick Add — Capture From Anywhere',
    description:
      'The Quick Add button (+) in the top navigation bar lets you capture a thought without leaving whatever page you\'re on. Tap it, type your item, and press Enter. It goes straight to your Inbox as unprocessed stuff. The input stays open so you can rapid-fire multiple items — press Escape when you\'re done. On mobile, a floating + button in the bottom-right corner does the same thing. It works offline too — what you capture waits on your device and is sent when you\'re back online. Links you type or paste go to the item\'s description, and so do further lines of pasted text. On Pro and Team plans the buttons around the field add more: + attaches files, the microphone records a voice memo of up to 5 minutes (it turns into Add once you have typed or attached something), and on a phone the camera button takes or picks a photo — in the iPhone app it shows your latest photos under the bar, one tap each. On a computer you can also drop files onto the Inbox page or paste a screenshot into the field. Several files in one capture become one Inbox item, and with no title typed the item gets one automatically (for example "Photo · 25 Oct 14:32"). Your plan\'s attachment limits apply — a file that doesn\'t fit is marked red and isn\'t added.',
  },
  ...(APP_LIVE ? [{
    title: 'WhatsNextAction on iPhone and Apple Watch',
    description:
      'Get the WhatsNextAction app from the App Store and sign in with the same account — your lists are the same as on the web. The tabs at the bottom are Engage, Inbox, Calendar, Projects and Lists; the round capture button on each list adds to your Inbox by text, photo, voice memo or file. Share from any app to WhatsNextAction, add the widgets to your Home Screen or Lock Screen, ask Siri to add to WhatsNextAction, and use the Apple Watch app for your Next list, voice capture and Complete. The app works offline and sends your changes when you\'re back online. Plans can also be bought in the app through the App Store.',
  }] : []),
  ...(BOTH_LIVE ? [{
    title: 'WhatsNextAction on Android and Wear OS',
    description:
      'Get the WhatsNextAction app from Google Play (Android 12 or later) and sign in with the same account — your lists are the same as on the web. The tabs at the bottom are Engage, Inbox, Calendar, Projects and Lists; the round capture button on each list adds to your Inbox by text, photo, voice memo or file. Share from any app to WNA, add the Overview and List widgets to your home screen and Quick Add to your lock screen, touch and hold the app icon for the Capture, Voice memo and Today shortcuts, and add the Add to Inbox tile to Quick Settings. On a Wear OS watch (Wear OS 4 or later) you see your Next list, complete actions and capture by text — or by voice on Pro and Team. The app works offline and sends your changes when you\'re back online. Plans can also be bought in the app through Google Play.',
  }] : []),
  {
    title: 'Capture by Email (Pro & Team)',
    description:
      'On Pro and Team plans you can send things straight to your Inbox by email. Open Settings and generate your personal inbox address, then copy it and email or forward anything to it — the subject becomes the item title and the body becomes its description. Attached files are imported up to your plan\'s limits — any file that doesn\'t fit is listed at the end of the item\'s description, and an email over 25 MB arrives as a note only (subject and sender, without its content). Every item that arrives by email ends with the line "Captured by email" in its description. Use the toggle to pause and resume capture, and reset the address at any time if you ever want to retire the old one. Each plan has a daily limit on inbound emails (50 per day on Pro, 100 per day on Team). On the Free plan this feature is locked — upgrade to unlock it.',
  },
  {
    title: 'From Stuff to Action',
    description:
      'Everything starts as "stuff" in your Inbox — a raw item with just a title. During Clarify, the app asks: Is this actionable? If yes, is it one step (action) or multiple steps (project)? If it\'s a single action that takes under two minutes, do it now. Otherwise, you create an action with optional tags, dates, and a description. If it\'s not actionable, file it as Reference, park it in Someday/Maybe, or Trash it.',
  },
  {
    title: 'Moving Items Between Lists',
    description:
      'There are two ways to move items. From any detail page, use the "Move" dropdown to pick a destination — Next Actions, Today, Calendar, Waiting For, Projects, Someday, or Reference. Some destinations ask for extra information (a date for Calendar, a name for Waiting For). You can also drag items from a list directly onto sidebar menu items to move them in one gesture. On a phone, swipe a row right to complete it (in the Inbox, to clarify it), swipe left to move it to Trash, and pull down at the top of a list to refresh it.',
  },
  {
    title: 'Working With Detail Pages',
    description:
      'Tap any item in a list to open its detail page. There you can edit the title and description by clicking on them, add tags, set due dates and deferred dates, attach files, and leave comments. Navigation arrows at the top let you step through items without going back to the list. Action buttons at the top change based on the item\'s state — complete, move, trash, undo, or activate.',
  },
  {
    title: 'Setting Up Your First Project',
    description:
      'A project is any outcome that needs more than one action to complete. Go to Projects and add one with a title and an outcome that answers two questions: why does this project matter, and what does done look like? If you keep Horizons of Focus, you can also pick the area of focus and the goal the project serves — both are optional. Then add action steps from the project detail page. The first action becomes your Next Action automatically, and when you complete it, the next one in the backlog promotes to take its place. On the Free plan you can keep up to 7 active projects at once; Pro and Team plans are unlimited. A project you repeat can be saved as a template from its More menu (⋯) and reused from Projects → Templates.',
  },
  {
    title: 'Brainstorming a Project',
    description:
      'Before you plan the steps, get every idea about a project out of your head. Open it from the Brainstorm section on the project page, which shows how many ideas it holds: the project sits in the middle of a mind map and its outcome stays in view at the top. On a computer, press Tab to add an idea under the selected one and Enter for the next one; drag ideas anywhere, drop one on another idea to put it under that one, and fold a branch to hide its ideas. Arrow keys move between ideas, Space edits and Delete removes an idea with its branch. On a phone you see one idea at a time with the ideas under it: tap an idea to go deeper, use the arrows at the top (or swipe left or right) to go to the next idea on the same level, and tap the back link at the top to go up one level. Tap Add idea to add an idea. To rename an idea, open it and tap its name, or use Rename in the ⋯ menu, next to Move to, Delete, Turn into actions and Help. A deleted or moved idea comes back with Undo in the message at the bottom. Everything saves on its own, and Undo / Redo (Ctrl/⌘ Z and Ctrl/⌘ Shift Z) take back changes while the brainstorm is open. When you are ready, tap Turn into actions: every idea with no ideas under it is listed and ticked — untick anything that isn\'t an action, and the rest are added to the end of the project backlog. Or tap Convert with AI next to it (in the ⋯ menu on a phone): the AI assistant reads the whole brainstorm, rewrites ideas into concrete actions, merges duplicates and leaves out what isn\'t an action. Its proposal opens in the same review, ticked — click an action to edit it, untick what you don\'t want, and add the rest. It costs one request, used when the proposal arrives, even if you then cancel. Converted ideas get a check mark, so the next round lists only new ideas; remove the mark with Mark as not converted to turn an idea into an action again. You can also ask the AI assistant in the conversation to turn a project\'s brainstorm into actions: it adds them to the end of the backlog and gives those ideas the same check mark, so asking again doesn\'t add them twice. In the backlog, tap Do next on the action you want to do first. On a shared project only the project owner edits the brainstorm — members can view it.',
  },
  {
    title: 'Attaching Files and Adding Comments',
    description:
      'Every action, project, and stuff item has an Attachments section and a Comments section on its detail page. Attach files by clicking the upload area or dragging files onto it (up to 10 files per item; max file size 5 MB on Free, 20 MB on Pro, 50 MB on Team). Images and PDFs can be previewed in the app. Use comments to add notes, record progress, or leave context for yourself — each item supports up to 50 comments, and each comment can be up to 2,000 characters.',
  },
  {
    title: 'Keeping a Reference Library',
    description:
      'The Reference section is a file manager for non-actionable material you want to keep — documents, images, PDFs, and notes. Organize files into folders, search across everything, switch between list and grid views, and preview images and PDFs without downloading. Your storage allowance grows with your plan (50 MB on Free, 250 MB on Pro, 1 GB per user on Team). On the Free plan your WhatsNextAction (Local) files are view-only; upgrade to Pro or Team to upload and organize them — or connect Google Drive in Settings and organize files freely on the Google Drive side of Reference, on any plan.',
  },
  {
    title: 'Storing Files in Google Drive',
    description:
      'Connect Google Drive in Settings → Storage to keep reference files in your own Drive, on any plan. A Local | Google Drive switch appears at the top of Reference — each side has its own folders, files and trash. Files on the Google Drive side don\'t use your WhatsNextAction storage. Move a file or folder between sides from its menu, and choose in Settings whether new attachments are saved locally or in Google Drive.',
  },
  {
    title: 'Syncing With Google Calendar (Pro & Team)',
    description:
      'Connect Google Calendar in Settings → Calendar Sync to see your scheduled actions next to the rest of your day. WhatsNextAction can create its own calendar in your Google account; scheduled actions then sync both ways — move one in Google and it moves here too. Events you add to the WhatsNextAction calendar in Google arrive as scheduled actions.',
  },
  {
    title: 'Reviewing What You\'ve Completed',
    description:
      'The Completed section is your accomplishment record. Items are grouped by recency — Today, Yesterday, earlier this week, last week, and so on — so you can see what you finished and when. Pinned above the list, productivity charts show how much you complete over time (by day this week, by week this month, and by month this year), highlighting your best day. To bring something back, simply uncheck it and it returns to its previous list.',
  },
  {
    title: 'Working With Others (Team)',
    description:
      'On the Team plan you can collaborate with other people. Connect with someone by sending an invitation to their email from the Connections page — anyone, on any plan, can accept or decline an invitation they receive. Once connected, you can delegate an action to a connection: it lands in their Inbox and moves to your Waiting For list, and when they complete or trash it you get a "Done." note and the action returns to your Next Actions (or your Calendar if it was scheduled) automatically. You can also share a whole project with connections, giving each person Write or Read-only access so you can work the backlog together. Free and Pro users can receive and accept invitations; sending invitations, delegating, and sharing projects require the Team plan.',
  },
  {
    title: 'Upgrading Your Plan',
    description:
      'Open Settings → Plan and tap Upgrade (or pick a plan on the Pricing page). Choose Pro or Team, monthly or yearly, enter your billing address, agree to the Terms of Service, and tap Subscribe and pay to continue to our payment provider\'s secure checkout, where you enter your card. Prices are in EUR and include VAT. Once the payment is confirmed your new plan is active right away, and an invoice is emailed to you. Your subscription renews automatically; you can cancel it at any time from Settings and keep your plan until the end of the paid period. Upgrading also lifts the Free limits — a project brainstorm, for example, holds up to 50 ideas on Free and up to 1000 on Pro and Team.',
  },
  {
    title: 'Customizing Your Settings',
    description:
      'Visit Settings to personalize the app. Settings are grouped into Account, Preferences and Integrations. Under Account, add your name and a picture — the people you work with see them instead of just your email. Choose a theme (light, dark, or match your system), set your calendar preferences (week start day, time format, business hours and business days), customize your quick-add tags for quick tagging, and choose whether new items appear at the top or bottom of lists. You can also enable or disable the Weekly Review and Horizons of Focus, manage notifications, change your password, review active sessions, delete your account, manage your plan and billing, and log out (the last item of the settings list) from here. Changes save automatically.',
  },
  {
    title: 'Connecting an AI App',
    description:
      'You can let an AI app you already use, such as Claude or ChatGPT, work in your WhatsNextAction account on your instructions, on every plan. In ChatGPT, install WhatsNextAction from the ChatGPT app directory. ChatGPT doesn\'t need an address. In Claude or another AI app that supports MCP, open Settings → AI Apps and tap Copy next to the address under Connect an AI app, then add that address as a connector in your AI app. The AI app opens WhatsNextAction: sign in if needed, check which app is asking and where you will return, and tap Allow access. From then on the AI app can see and change your Inbox, actions, projects, calendar, Horizons and your other GTD lists with the same rules and plan limits as the app. It can also delegate actions, share projects and invite or remove people, just as you can. It can move items to Trash and restore them, and it can delete things that have no Trash: Horizons items, brainstorm ideas, recurring actions, project templates and attachments. It can list, download, add and replace the files attached to your items, within your plan\'s attachment limits: a small image, PDF or text file it can read itself, and for any other file, such as a voice memo, it gives you a download link that works for 15 minutes. It can\'t open Reference, empty the Trash, or change your settings, account or billing. To disconnect an AI app, remove it in Settings → AI Apps. Step-by-step guides for Claude and ChatGPT are in Help → Connect Your Own AI.',
  },
  {
    title: 'Working With the AI Assistant',
    description:
      'The AI assistant does work in your account for you, on every plan. Click the AI button (the sparkles) in the top bar to open the conversation — the one you have open, or an empty one for a new request. Type what you want in the field at the bottom of the panel — for example "sort out Today", "clear my calendar on Friday" or "create a project Moving with 5 steps". The assistant knows the page you have open — the item, the list with its tags, the calendar day or week, the search or the brainstorm — so a short request such as "sort this" or "move to tomorrow" is enough; the line above the field shows what it will use. To ask about something else, just name it. On a computer you can also press Cmd/Ctrl+K, type your request and choose Tell AI what to do, the last row under Create. On a phone you can speak your request with your keyboard\'s dictation. The conversation opens in a panel on the right (full screen on a phone) while the page under it stays as it was. The assistant works with your Inbox, actions, projects, calendar, Horizons and your other lists, with the same rules and plan limits as the app; it can\'t open Reference or change your settings, account or billing. Under each reply it lists the Changes it made — click one to open the item. If it needs more information it asks, and you answer with one tap or a reply. Before it moves anything to Trash or acts on other people (delegating, sharing, inviting or removing members), it asks you to Go ahead or Cancel. While it works, it lists each step as it goes — what it is doing now next to the spinner, and a check mark on each step it finished — and it makes its changes one at a time, so you can watch them arrive in the list you have open. Afterwards, Show steps under its reply opens the steps again. Press Stop to end a request early — what it already did is kept. Your conversation stays until you start a new one (⋯ → New conversation) or after 30 days without activity; The AI button, or Open AI conversation in the command palette, brings you back to it. The assistant also keeps notes about how you work, such as "work tasks get @work". In Settings → AI Assistant you see your credits, choose the model (bigger models think better and use more credits), view, edit or clear its memory, and buy credit packs. Each request uses credits: every plan gets monthly credits, and packs add more when you need them. It replies in the language you write in, and it never translates or renames your items unless you ask. The assistant can make mistakes, so check its changes.',
  },
  {
    title: 'Notifications',
    description:
      'A notification bell in the top navigation bar shows in-app alerts — delegated actions, delegation completions, connection invitations, shared-project activity, project-needs-next-action reminders, and the reminders you set on scheduled actions — with an unread count. Notifications are marked as read as soon as you see them in the open list; click one to jump straight to the relevant item. WhatsNextAction can also send you helpful emails: a daily digest (your overdue, today, and next actions), alerts when a project is missing a next action, updates about delegations and connection invitations, and occasional product announcements. Control email from Settings — a master toggle turns all email on or off, and individual toggles let you enable or disable each type. Security emails (verification, password resets, login alerts), subscription and payment notices, and service notices (terms changes, maintenance, security) are always delivered and cannot be turned off. In-app notifications are always on. You can also get notifications on your computer or phone, even when WhatsNextAction is closed: choose Turn on when the app offers it after you sign in, or use Web notifications on this device in Settings → Notifications.',
  },
]
