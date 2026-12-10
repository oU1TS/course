# Kali Linux 1st Class Part 01

**Source:** [https://www.youtube.com/watch?v=lKJSEcNru5Q](https://www.youtube.com/watch?v=lKJSEcNru5Q)

## Transcript

Why is it taking so long to load here? That's the issue with Discord—if the server region isn't set properly (like India), the connection buffers a lot. Only the admins can change that. Let me try joining from here for a second.

Also, so many Discord accounts got hacked today! You must have seen all the spam messages flooding our server and other accounts this morning. I checked mine, and luckily I'm fine. And last night, Microsoft 365 went down too.

*(Checking audio and screen share)*
Brother, a yellow warning icon keeps popping up next to your profile—your network might be fluctuating. My goal right now is to see your VirtualBox setup. Is my voice clear?
*(Student: Yes, your voice is clear.)*
Okay, great. Click "Next." What happened? You probably only shared a single window instead of your entire screen, or Discord threw a network disconnection warning. Share your **Entire Screen** so we can see everything.

Click "Yes" and "Next" through the prompts. Do you already have Kali Linux downloaded?
*(Student: No, downloading it right now.)*
That's why I asked you to set it up yesterday—it saves us a lot of hassle during class! Yesterday, with the Microsoft outage, I had to rebuild three remote labs myself and thought my account was locked after entering my password three times.

Okay, let's get Kali Linux downloaded first. Open Chrome or any browser, search for Kali Linux, and go to the download page. Yes, go ahead and record the session—recording is important. Do you have IDM (Internet Download Manager) or Free Download Manager installed? It speeds up large downloads significantly. Looks like you don't have it installed—no worries, just download it directly through the browser.

Click on "Recommended" -> "Installer Images" on the left. Yes, that top one on the left—click download. Let's see how long it takes... 25 minutes. While that downloads in the background, open a new tab and go to **Linux Survival** (`linuxsurvival.com`). You can practice basic Linux commands interactively right there on the website without needing anything installed yet.

You can learn a lot on your own by reading and practicing on Linux Survival, and I'll also share my screen to walk you through things directly. Give me one second to close a few personal files and switch from Discord Web to the Discord desktop app so the stream is smoother.

Can you see my screen now?
*(Student: Still loading... okay, yes, it's visible now!)*
Awesome. I'll send you a command list later, but for now, let's look directly at the system. I'll show you a few things and give you some homework.

Yesterday I mentioned that we'll be learning via the **CLI (Command Line Interface)**, though as a regular user, you can also navigate Linux graphically just like Windows. Look at this icon—this is the File Explorer (File Manager). Inside, you see `Downloads`, `Documents`, `Music`, and so on, very similar to Windows, with a few structural differences.

On my machine, I have a dual-boot setup with **Parrot OS** as my primary operating system and **Windows** as my secondary OS (shown here as "Basic Data Partition"). When you use VirtualBox, you won't see your host Windows drives—you'll only see the virtual disk space you allocated.

Look at this forward slash (`/`) in the file system: this is Linux's **root directory**, equivalent to the `C:\` drive in Windows (where `Windows` and `System32` live). In the next class, I'll explain in detail what each folder inside `/` stores. Today, I'll show you just a few basic commands so you can start navigating via the command line.

Keep one thing in mind in the terminal: when you install Linux, you set a **username** and a **machine name (hostname)**, which appear right in your terminal prompt. And how do you know you're currently in your user home directory? Look at this wavy tilde symbol (`~`)—that indicates you're in your user space (user mode).

When you switch to `/`, that forward slash means you are inside the root directory—the top-level directory where the core operating system files are hosted.

Now, there is a fundamental command called **`ls`** (short for *list directory contents*). It lists all files and folders inside your current directory. When I run `ls` inside `/`, we see directories like `bin`, `etc`, `boot`, `sbin`, `sys`, and so on—which match the exact folders we saw in the graphical File Manager under `/`.

Let's look inside `/boot` as an example: this contains the files and bootloader (GRUB) configurations that load when you power on your PC—including the boot splash wallpaper. Because these are critical system files, deleting or modifying them improperly can cause the OS to crash or throw an error on startup.

Now let's practice navigating between directories in the terminal. After using `ls` to see what's inside a folder, we use the **`cd`** (*change directory*) command to move into another folder... *(video cuts off as instructor begins demonstrating `cd`)*