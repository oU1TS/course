Here is the complete English translation of the transcript, with speech-to-text errors, technical terminology (such as Linux directories, commands, and tools), and sentence flow corrected for clarity while preserving the speaker's conversational tone and timestamps.

---

# Linux Fundamentals 03

**Source:** [https://www.youtube.com/watch?v=h37PHyBAQTk](https://www.youtube.com/watch?v=h37PHyBAQTk)

## Transcript

File system and hierarchy. We can compare this to the files inside the C: drive in Windows.

Okay. So, just like in Windows we dedicate an entire partition or drive for the operating system, similarly in Linux, a file system structure is allocated where all the necessary operating system files are stored.

Okay? In Windows' C: drive, we see various folders like `System32`, `Windows`, `Program Files`, `Program Files (x86)`, and so on. Similar things exist here in Linux as well. Let me read through this a bit so it's easier for you to understand: "The Linux File Hierarchy Structure or Filesystem Hierarchy Standard (FHS) defines the directory structure and directory contents in Unix-like operating systems. It is maintained by the Linux Foundation."

This means the entire directory system was designed through the Linux Foundation. While Windows can sometimes feel a bit scattered with things spread across different folders, Linux's structure is much more organized. "In the FHS, all files and directories appear under the root directory (`/`), even if they are stored on different physical or virtual devices."

No matter how many physical or virtual devices you have, everything appears under the root directory—all operating system-related files are structured there. "Some of these directories only exist on a particular system if certain subsystems, such as the X Window System, are installed."

This means if there are specific subsystems or graphical environment files installed, their corresponding directories will exist there. "Most of these directories exist in all Unix operating systems and are generally used in much the same way."

Most Unix-like operating systems store things in this exact manner—like `/bin`, `/boot`, `/etc`, `/home`, and so on. "However, the descriptions here are used specifically for Linux and are not considered authoritative for platforms other than Linux." Basically, other non-Unix platforms don't maintain or use this exact system.

Let me give you a quick overview before diving deep:

* `/bin`: Stands for essential user command binaries. The executable files for the commands users run are stored here.
* `/boot`: Contains static files of the boot loader. When we press the power button on our PC, everything that happens from turning it on until reaching the desktop login interface in Parrot OS, Ubuntu, or any Linux distro is handled by the boot loader in the `/boot` directory.
* `/dev`: Stands for device files—not "developer." Files representing connected hardware devices are stored here.

These topics can feel a bit complex at first; you'll grasp them gradually, not all in one day. Still, I'll explain them as simply as possible.

Next, after `/dev` comes `/etc`. This holds host-specific system configuration files.

* `/home`: User home directories. Just like in Windows where a user has Downloads, Music, Videos, Screenshots, and Pictures, all those personal files live inside `/home`. It's the user's personal space.
* `/lib`: Shared library files. To run a package or application, various dependencies and supporting files are required, and those live in `/lib`.

Someone asked for an example of a library—as we scroll down, there are examples for all of these, and I'll explain them then. Just chill, we'll cover everything step by step. Giving a quick overview now just helps warm up your brain so you don't get lost later.

Next is `/media`: Removable media. Look here under my "Disks & Devices"—it shows "SD Camera." That's an SD memory card inserted into my laptop, like the ones used in DSLRs. If I physically eject it—see, it disappeared. And if I insert my Sony 4GB memory card again, it should pop back up...

Well, it didn't mount automatically this time after removing it, probably a minor internal quirk. Anyway, `/media` is for removable external devices like SD cards and USB sticks. Let's move on.

Next is `/mnt`: Temporarily mounted filesystems. I can show you a good example of this. Look here: this "Basic Data Partition" is my Windows partition. Even though it's on my internal hard drive alongside this metadata partition, Linux treats external or secondary mounted partitions under `/mnt`. If I unlock and mount it, see? We can access my Windows files—`Windows`, `System32`, `Program Files`, my XAMPP server, `ProgramData`, Desktop, Documents, Epic Games Installer, NVIDIA, Microsoft, OneDrive—all right here. These mounted filesystems are accessed via `/mnt`. Got it? Okay.

Next is `/opt`: Add-on application software packages. I don't use this heavily myself, but essentially third-party software packages that you install manually get stored here. We'll see more details below.

* `/sbin`: System binaries. I'll give examples shortly.
* `/srv`: Data for services provided by the system. For example, while services like date/time or web servers run on the system, the data needed to serve those processes resides in `/srv`.
* `/tmp`: Temporary files.
* `/usr`: This doesn't stand for "user" directly, though it holds user utilities and applications.
* `/proc`: Process information. We find details about running processes here.

Okay, makes sense? Now let's look at the **Root Directory (`/`)**: "At the top of every Linux file system is the root directory, represented by a forward slash (`/`). It is the base point; no directory exists above it."

Let me show you in the terminal. Does anyone remember what this wavy symbol (`~`) is called? Anyone? Can you hear me?
*(Student: A sign for what?)*
This symbol right here (`~`), I mentioned its specific name before. Is it root? No, not root—it's inside home! I've repeated this many times. Ashraful isn't answering, probably eating rice. Nuru, listen: this tilde (`~`) represents the current user's home directory—the user's world (`red@saif`). Right now, when I check `/home`, inside it is the user's folder (`red` or `saif`), where the user's files live. Got it?

Everyone, please give me a quick response so I know you're following. Yes, Ashraf, Colin, Supto, Nusrat—okay, good. Let me take a quick screenshot and ask ChatGPT for a super short summary of the kernel/root structure just to keep things crisp... Look, it gave me full commands too! Never mind, let's keep that aside for now.

Talking about root (`/`): As I mentioned the other day, you can think of `/` like the C: drive in Windows. System files live here, and regular users aren't allowed to freely modify them. If something gets deleted here, or if corrupted/malicious files are added, the entire OS (Windows or Parrot/Linux) can malfunction. So without proper authorization, no changes can be made here. That's the root directory in a nutshell.

Let me read these two lines: "If you look at the file system graphically, you will see all other directories branching from this root directory. Only the root user has the permission to modify the contents inside this directory."

Watch: if I go to `/` and then into `/etc` (`cd /etc`), if I want to make any changes here, I must switch to the superuser (`sudo su`). Otherwise, I can't modify anything. Look at these `.conf` files—configuration files, like `host.conf`. "Configuration" means settings. Any file ending in `.conf` holds system or application settings. If you blindly change something in here without knowing what you're doing, you'll break your operating system.

Next: "Regular users cannot make changes here. For example, if you try to create a file in `/` as a non-root user, you will encounter a permission error." Let's test that! As user `saif`, if I try `mkdir /saif`, see? `Permission denied`. It won't let me create anything in `/`.

Now, if I use `sudo` (or switch to root with `sudo su`, enter my password, and become `root@parrot`), and then create the directory `saif`, it creates it immediately! Until I became the root user, I couldn't do anything in `/`. Now let me delete that test folder using `rm -rf saif`—which means remove recursively and forcefully. Earlier, `saif` was sitting right next to `proc` when I ran `ls`, and now it's gone. So, you cannot make changes in the root directory without superuser privileges.

Next, let's look at **`/bin`**: "The `/bin` directory contains essential commands and binaries needed by all users, including `cp`, `ls`, `ssh`, etc."

Every command we run—what it does, what arguments it takes—is already programmed and stored as a binary executable file inside `/bin`. When I type `ls`, it works because `ls` is defined there. If I type something random like `saif` or `asa`, it says `bash: command not found`, because no binary exists for that.

If I type `ss` (socket statistics, a networking command), it outputs local addresses, ports, peer addresses, and ports. Even though I just typed two letters (`ss`), it executed because its binary program is stored in `/bin`. That's what binary files are: executable programs required to run common Linux commands in single-user or multi-user mode, such as `ps`, `ls`, `ping`, `grep`, `cp`, etc.

Moving on to **`/boot`**: "This directory stores all the files required for booting the system."

Let me show you a quick example of the Parrot OS boot animation... Ignore the random unrelated search results here. Look: when you power on the machine, the Parrot logo appears, text scrolls during startup, and then you reach the login screen before entering the desktop environment. Everything that happens from pressing the power button while the laptop is off until the login screen loads is governed by the files in `/boot`.

*(Student asks: Can I change that boot splash image?)*
Yes, if you're skilled enough to know which configuration file to edit, you can even put your own face there! It's open-source, no problem at all.

"It includes the GRUB boot loader configuration and essential kernel files that are loaded during startup." Without the kernel and these boot image files—like `initrd`, `vmlinuz`, and `grub` files under `/boot`—the OS cannot boot or load.

Next, what is **`/dev`**? Device files. "Device files in Linux are stored in this directory. These are special files that act as an interface between hardware and software."

As we discussed, the kernel manages hardware. When you plug in headphones, a USB flash drive, or a microphone, how does Linux know whether it's a storage drive or an audio device? That's handled through device files in `/dev`.

"Device files are of two types: **block devices** (such as hard drives) and **character devices** (such as microphones and speakers). Examples include `/dev/sda` and `/dev/sda1` for disk partitions." Every partition has its own separate entry. Let's check my devices... still didn't pick up my SD card, weird, it worked fine all these days. Never mind, no need to fix it right now.

So we learned two new terms: Linux device files come in two types:

1. **Block devices**: Storage devices like hard drives and SSDs that read/write data in blocks.
2. **Character devices**: Devices like microphones, speakers, headphones, network interfaces, or phones connected via USB that stream data character-by-character.
"This includes terminal devices (`tty`), USB devices, or anything else attached to the system, such as `/dev/tty0` or `/dev/usbmon0`."

There's a lot more under the hood here, of course, which we can't cover all in one day. As beginners, knowing this core foundation is enough—as you explore more, you'll pick up the rest naturally. Don't worry about mastering everything in a few classes.

*(Audio/network lag interruption)*
Is my voice lagging? A bit? That's your network, bro—is anyone else having issues? No? Then change your PC! *(joking around with students about selling a Panjabi or bed to buy a new PC)* Okay, hush, listen up!

Next is **`/etc`**: This has a full form—**Editable Text Configuration**. "It contains configuration files for the system, applications, user services, and tools, or host-specific system configuration files. For example, user details like UID and local addresses are defined here."

*(Network ping spikes to 1500ms; instructor switches servers and ping drops to 56ms)*
Alright, crystal clear now? Good. Where were we?

Right—since `/etc` contains editable text configuration files, as a root user you have permission to go into this folder and modify settings for applications or the system. Think of it like setting up MinGW in Windows to run C/C++ in VS Code: in Windows, you browse into Code::Blocks, find the `MinGW\bin` path, copy it, open Environment Variables through the GUI, and paste the path so VS Code recognizes it. In Linux, you do similar system and application configurations manually by editing text files inside `/etc`. Because it's done manually, it's sensitive—if you put a typo in there, things will break.

Next, let's look at **`/home`**: "Every non-root user has a personal directory inside `/home`. For example, if your username is `anshu`, your personal directory would be `/home/anshu`." In my case, my username is `saif`, so my path is `/home/saif` (shown as `red@saif` in my prompt), and running `ls` shows all my personal files.

"Users can create, delete, or modify files in their own home directory. Accessing another user's home directory depends on security permissions." If permissions are granted, I could access another user's directory; otherwise, it's restricted. So `/home` is where all regular users store their personal files—music, videos, documents, and so on.

Next is **`/lib`**: Library files. "Applications require shared libraries to run, which are stored in `/lib`. They include dynamic libraries needed during runtime. For example, Apache server libraries are available here."

In Python, we import libraries like `NumPy`, `Pandas`, or `Matplotlib`. Similarly, system applications need shared library files and dependencies—small packages of pre-written code—to run. Those live in `/lib`. When you launch Apache or the Brave browser, the system pulls the necessary shared libraries from `/lib` so the program can run properly. Library filenames typically look like `ld*` or `lib*.so.*`.

Next is **`/media`**: As I explained earlier, "Removable devices like USBs, CDs, and flash drives are mounted under `/media`." When you connect a device, the OS retrieves its data via `/media` so you can browse its contents.

For example, back when laptops had CD-ROM drives, you'd press a button, insert a disc, and close the tray. Linux uses `/media` (such as `/media/cdrom`, `/media/floppy`, or `/media/cdrecorder`) to mount and read the contents of that removable media.

Next is **`/mnt`**: Mount. "When external drives are connected, they are temporarily mounted in `/mnt`. This is where their contents become accessible to the system." When you connect an external hard drive or an SSD inside an enclosure, you can mount and access its files through `/mnt`.

Next is **`/opt`**: Optional. "Third-party software and packages that are not part of the default system installation are stored in `/opt`."

For example, external applications like Google Chrome or Brave Browser that don't come pre-installed with the OS get stored here, along with their configuration and data files. Let's check `/opt` in my terminal (`cd /opt`, `ls`). Look: `brave.com` is right here! Inside `/opt/[brave.com/brave](https://brave.com/brave)`, we see all of Brave's application files and sandbox configurations. If I mess around and edit files in here, my browser will crash every time I open it.

Next is **`/sbin`**: System binaries. "This directory holds administrative binaries like `iptables`, firewall management tools, `fsck`, `init`, `route`, etc. These binary files are primarily for system administrators and typically require root privileges to execute."

Just like `/bin` holds commands for everyday users, `/sbin` holds critical internal binaries used by system administrators for system maintenance, networking, and security. You cannot run or modify these without root or admin privileges.

Next is **`/srv`**: Service data. "Site-specific data served by the system, such as data and scripts for web servers, data offered by FTP servers, and repositories for version control systems." So if you're running an Apache web server or an FTP server, the scripts and files being served live in `/srv`.

Next is **`/tmp`**: Temporary files. "Programs create temporary files during execution, which are stored in `/tmp`. These files are deleted automatically after the program finishes or when the system is restarted."

In Windows, we often open Run (`Win + R`), type `temp` or `%temp%`, and manually delete junk files. In Linux, `/tmp` handles this automatically. While Brave is running or tabs are open, temporary session/cache files sit in `/tmp`; once you close the app or reboot your PC, `/tmp` is cleared out automatically.

Finally, **`/usr`**: Unix System Resources. "Secondary hierarchy for read-only user data; contains the majority of multi-user utilities and applications. Contains binaries, libraries, documentation, and source code for second-level programs."

Inside `/usr`, you'll notice subdirectories that mirror the root directory: `/usr/bin`, `/usr/sbin`, `/usr/lib`, `/usr/local`, `/usr/share`, and `/usr/src`.
*(Student asks: What's the difference between `/bin` and `/usr/bin`?)*
Let's break that down clearly. Think of `/usr` as the main storage area for installed user software, utilities, and supporting files. While `/bin` holds the core binaries required by the OS itself to boot and run basic commands, `/usr/bin` and `/usr/sbin` hold the binaries for software and utilities installed for users (like Python, Java, `awk`, etc.). Look inside `/usr` on my system: we see `java`, `mingw32`, `lib`, `local`, `src`, and `share`. When I type `java` in the terminal, it knows how to execute and display its usage manual because its binaries and supporting files are stored in `/usr`. Remember: `/usr` is mainly used to store installed software and the files required to run them.

Next is **`/proc`**: Process information. "This directory provides detailed information about system processes. Each running process is assigned a unique ID (PID) and represented as a directory inside `/proc`. For example, `/proc/meminfo` provides data about memory usage, including total, free, buffer, and cache statistics."

Let me run `htop` in the terminal to show you. Look at all these running processes and real-time memory statistics—total RAM, used memory (12 GB), buffers, cache. All of that live data comes from `/proc`. It is a virtual (pseudo) filesystem managed directly by the kernel that holds text-based runtime information about every active process (`/proc/[PID]`) and system resource (like `/proc/uptime`).

Quick quiz for everyone: **Which directory is the origin point of the entire Linux file system?**
*(Students answer: B — `/`, the root directory)*
Correct! It's `/`. (Ignore the login prompt on this quiz site, we don't need to sign in.)

Let's do a quick recap of everything we covered today:

* **`/` (Root)**: The starting point of the entire Linux filesystem hierarchy.
* **`/bin`**: Essential user command binaries (`ls`, `cp`, `ping`, etc.).
* **`/boot`**: Boot loader files and kernel images required to start the OS.
* **`/dev`**: Device files representing hardware (block devices like hard drives and character devices like microphones/USBs).
* **`/etc`**: Editable text configuration files for the system and applications.
* **`/home`**: Personal directories for regular users to store their files.
* **`/lib`**: Shared library files and dependencies needed by applications.
* **`/media`**: Mount point for removable media (CDs, SD cards, USB drives).
* **`/mnt`**: Temporary mount point for external drives and filesystems.
* **`/opt`**: Optional third-party software packages (like Brave or Chrome).
* **`/sbin`**: System administration binaries requiring root privileges (`iptables`, `fsck`, `route`).
* **`/srv`**: Data and scripts served by system services (web/FTP servers).
* **`/tmp`**: Temporary files created by running programs, cleared upon reboot.
* **`/usr`**: User utilities, installed applications (like Java/Python), libraries, and documentation.
* **`/proc`**: Virtual filesystem containing real-time information about running processes and system resources.

That wraps up our overview of the Linux file system and hierarchy! I rushed a bit toward the end so we could finish within the hour, so feel free to review the recording. Class dismissed—thank you!