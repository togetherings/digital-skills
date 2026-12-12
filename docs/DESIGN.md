# Faya Digital Skills: design

What the course teaches, in what order, and the decisions behind it. The plan changes as lessons are made: change
this file with them. Each lesson is marked **done** (in the game), **planned** (agreed), or **proposed** (an idea not
yet agreed).

## How lessons work

- **One package per lesson.** A release has a zip for each lesson and, for each language, a bundle with all of
  them. No lesson is released on its own. Package ids follow the lesson's name (`kinds-of-phones`); until the first
  full release they can change without keeping old saves.
- **Learn and practise together.** Each Learn page explains one thing and has its own tasks to try right there, on
  the same page, on a pretend phone or computer beside it, with "Show me". Then the **Check**: scored, 80% passes. A
  task in the check counts when it's done without Show me, without skipping, and without the mistake it watches for.
- **Units are menu groups.** Each lesson's `config.menu.group` in `edugame.json`; the heading is
  `menu.<group>_heading` in `lang/`. A lesson's place in its unit is the order learners should meet it, but any
  lesson can be taken on its own.
- **Phones and Computers mirror each other**: the same lesson in the same place, then each device's own lessons.
- **"Either" lessons** for what's the same on both devices (The internet, Safety): the learner chooses phone or
  computer, guessed from the screen (touch only: phone), always in view and easy to change. The choice is kept in
  that lesson's save only: Kolibri and Moodle keep each package's save apart.
- **Simulate** what's risky or can't be seen from inside Kolibri (the pretend devices in `devices/`); use the real
  device for touch, the mouse, and typing, and real office programs for documents.
- **Desktops and laptops**: everything on computers works with a mouse or a touchpad, and checks count what was
  done, not how.

## Words and names

- **Unit names are short nouns.** Lesson names say what they teach ("Home screen and buttons", not "first steps").
- **Device words**: the pretend devices say Flashlight, Trash, Minimize, and Maximize. A real device's words follow
  its language setting (UK English, and phones set to West African English, say Torch and Bin; Windows says Recycle
  Bin), so lessons name both: "the flashlight (or torch)", "the Trash (or Bin)".
- **Apps and programs**: lessons name the commonly used ones and their free and open-source alternatives (WhatsApp
  and Signal, Xender and LocalSend, Microsoft Office and LibreOffice). On computers, say "apps (or programs)".
- **Made up**: companies and services (Faya Mobile, Faya Pay, Faya Store, FayaChat ...; never a real one, and never
  a name close to a real brand), the kola (KL), places, phone numbers with 555, and short codes. Real websites whose
  real pages we show keep their real names (Wikipedia, Vikidia, Internet-in-a-Box). Operating systems are named as
  they are (Android, Windows, Linux ...).
- **No syllabus names** in lessons: they serve several subjects and countries, and syllabi change.
- **Who uses it**: often a lab or a classroom with an Internet-in-a-Box and no central accounts, so a computer is
  shared on one account and learners' own accounts are in the server's programs (Kolibri). Many rely on mobile
  data, phones with little storage, and short codes.

## The course

### 1. Phones

Most of this unit works on tablets too: most tablets run Android, like most phones. Kinds of phones says so, and
says what needs a SIM card (calls, text messages, short codes).

1. **Kinds of phones** (done, `kinds-of-phones`): smartphones, feature phones, basic phones, and tablets; what every
   phone can do; Android (with each maker's look), iOS, and KaiOS; finding yours in About phone.
2. **Touch screens** (done, `touch-screens`): tap, double tap, touch and hold, drag, scroll, swipe, pinch to zoom
   (an extra), and all together. Levels, each with its best; a mouse works too.
3. **Home screen and buttons** (done, `home-screen-and-buttons`): unlocking with a PIN, apps, all apps, Back, Home,
   Recent apps, the notification panel and quick settings, Settings.
4. **Typing on a phone** (planned): the on-screen keyboard, numbers and symbols, autocorrect, accents.
5. **Phone settings** (planned): Wi-Fi, mobile data, sound, display, battery.
6. **Files on a phone** (planned): Gallery, Downloads, the Files app, freeing space. Many people don't know how,
   and phones with little storage fill up.
7. **Storage and SD cards** (planned): the SD card, and moving files between it and the phone's own storage.
8. **Installing apps** (planned): the store (Faya Store), and uninstalling.
9. **Sharing apps** (planned): getting apps from other people, the way most do (Xender and the like): "install
   unknown apps", the risks (tampered or incomplete copies), Android's developer verification (from 2027 worldwide:
   unregistered apps need extra steps), and open alternatives (LocalSend, F-Droid's Nearby, an F-Droid library on an
   Internet-in-a-Box).
10. **Calls and messages** (planned): calls, text messages, touch and hold on a message.
11. **Chat apps** (planned): FayaChat, like WhatsApp; why most people use a chat app (data or Wi-Fi costs less than
    text messages); groups, voice notes, forwarding; WhatsApp, Telegram, Signal.
12. **Short codes** (planned): dialling a code, answering its menu, airtime, data bundles, mobile money by code.
13. **Useful codes** (planned): your own number, the IMEI (*#06#), short numbers for messages, and never dialling a
    code someone sends you (call forwarding).

### 2. Computers

1. **Kinds of computers** (done, `kinds-of-computers`): desktops, all-in-ones, laptops, Chromebooks, mini PCs like
   the Raspberry Pi, and servers (an Internet-in-a-Box is a Raspberry Pi working as a server); Windows, Linux, macOS,
   and ChromeOS; finding yours in About this computer.
2. **Mouse and touchpad** (done, `mouse-and-touchpad`): point, click, double-click, right-click, drag, scroll,
   middle-click (an extra, also Ctrl+click), and all together. It asks mouse, touchpad, or both, and gives tips for
   that.
3. **Desktop and windows** (done, `desktop-and-windows`): the desktop, the app menu, the taskbar, windows (minimize,
   maximize, restore, move, close), the mouse's buttons, the desktop's right-click menu. To add: resizing windows,
   and shutting down and restarting.
4. **The keyboard** (planned): special keys and shortcuts. Touch typing is LIT (Lessons In Typing).
5. **Computer settings** (planned): Wi-Fi, sound, display, power.
6. **Files on a computer** (done, `files-on-a-computer`): folders and places, Back and Up, new folders, renaming,
   moving and copying, the Trash, saving a note.
7. **Drives and file paths** (planned): C:, a USB drive, paths, removing a USB drive safely.
8. **Installing programs** (planned): stores, installer files, the admin prompt, unwanted extras, uninstalling.
9. **Shared computers** (planned): on one shared account (the usual set-up), sign out of websites and the server's
   programs when done, don't let the browser save passwords, close what's yours, private windows; locking the
   screen; separate and guest accounts where a computer has them.
10. **Printing and PDFs** (planned): printing from any program, choosing the printer and copies, print to PDF.
11. **Phone and computer together** (planned): moving files between them by cable or LocalSend; charging a phone
    from a computer.

### 3. The internet

1. **Using a browser** (done, `using-a-browser`, either device): addresses, links, Back and Forward, the address
   bar, secure pages, tabs; real pages from Wikipedia (Vikidia in French) and an Internet-in-a-Box.
2. **Data: sizes and speeds** (planned, either): KB, MB, and GB for data bundles and storage; what things use;
   2G to 5G, Wi-Fi, Mbps, bits and bytes; saving data. Here rather than in Hardware: most learners meet these words
   in data bundles. Maybe two lessons.
3. **Searching** (planned, either): Faya Search, reading results, ads.
4. **Downloading safely** (proposed, either).
5. **Email** (proposed, either): webmail in the browser.
6. **Shopping online** (proposed, either).
7. **Social media** (proposed, either).

### 4. Safety

Every "is this a trick?" lesson is here, by the trick rather than by where it happens; lessons in other units teach
the skill and point here.

1. **Scam or not?** (done, `scam-or-not`, phone): signs of a scam in messages and web pages, deleting one without
   tapping its link, checking in the real app.
2. **Is this site real?** (planned, either): look-alike addresses and fake pages.
3. **Fake apps** (planned).
4. **Codes and account theft** (planned): "send me the code", stolen chat accounts.
5. **Password managers** (planned): strong passwords are hard to remember. Remember a few (the phone's PIN, the
   password manager's own, your main email, your mobile money PIN), and let the manager make and keep the rest, with
   a written backup kept safe. KeePassDX and KeePassXC (offline), Bitwarden, the phone's own.
6. **Privacy** (planned): what to share and what not to.

### 5. Software (planned)

1. **What software is**: operating systems and apps, in more depth than the Kinds lessons; versions.
2. **Open source software**: what it is and why it matters; free, "free with ads", and pirated.
3. **Updates**: why they matter, saving data, phones that stop getting them.
4. **Choosing apps**: common ones and open alternatives, permissions, ads, Lite versions.
5. **File types and default apps**: .pdf, .docx, .mp3, .apk, .exe; Open with.

### 6. Hardware (planned)

After Software: together they show the difference.

1. **Setting up a computer**: the screen, keyboard, mouse, power, and what each cable and port is for (USB-A, USB-C,
   HDMI, VGA, Ethernet, audio, chargers).
2. **Phone chargers, cables, and slots**: charging, the SIM and SD card slots, OTG adapters.
3. **Inside a computer**: the motherboard, CPU and cooler, RAM, graphics card, power supply, drives, and case, and
   putting a desktop together (a game of putting the parts in place); laptops and phones have the same parts,
   smaller, often not swappable; RAM and storage; drive speeds.
4. **Choosing a used phone or computer** (proposed): what its numbers mean.

### 7. Office programs (planned)

Several lessons for each program, in real LibreOffice or Collabora Office, with a "check my file" task.

1. **Office basics** (proposed): opening, saving, file types (.docx, .odt), PDF, printing.
2. **Documents** (several lessons).
3. **Spreadsheets** (several lessons).
4. **Presentations** (several lessons).

### 8. Command line (later)

The Linux command line. Open-source games that teach it, to look at first: GameShell (a real terminal; French and
English), Bashcrawl (a dungeon of folders; GPL-3.0), Terminus (in the browser), Command Line Heroes: Bash. Free but not
open source: OverTheWire Bandit (needs the internet), Linux Journey.

### 9. Coding (much later)

Binary and hexadecimal, and coding.
