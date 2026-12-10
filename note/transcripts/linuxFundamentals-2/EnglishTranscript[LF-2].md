# Linux Fundamentals 02

**Source:** [https://www.youtube.com/watch?v=tfatikeQwUU](https://www.youtube.com/watch?v=tfatikeQwUU)

## Transcript

...couldn't start due to unavoidable reasons.

Click on "Watch Stream" first so you can see his shared screen. Got it?
*(Student: Yes, got it.)*
Okay, great. So today, I'll go over the theoretical parts again. My screen is clearly visible, right? Okay, look.

Out of everything we covered yesterday, I want to start by talking about what the **kernel** is. The kernel is a kind of manager—please respond everyone, can you hear me?
*(Students: Hello? Yes, yes.)*
Okay, good. Let me repeat: we'll talk specifically about the **Linux kernel**. What is a kernel? There are different types of kernels, and today the Linux kernel is implemented in almost every kind of modern device. What does a kernel actually do? Not just the Linux kernel, any kernel: it acts as a core interface—or a manager—that establishes smooth communication between software and hardware.

Let me give you an example. Suppose we have hardware and software. A mouse is an input device. When I move this mouse, I'm giving an input. That input goes to the kernel as a request. The kernel manager communicates with the hardware/display subsystem and tells it: "The mouse is being moved, show that feedback on the display." So the display outputs the cursor movement on my screen. The input starts at the hardware level (moving the mouse) and goes up to the software.

Conversely, suppose I want to play a song or a YouTube video from the software level. When I click the play button, the software sends a request to the kernel: "I want to play this audio." The kernel checks which audio driver or output device is active—for example, I have both built-in laptop speakers and my USB headset ("USB Audio Device Analog Stereo") connected, and I have the USB headset selected. The kernel routes the audio output through the USB driver to the exact port where my headset is plugged in, allowing me to hear the sound. The same thing happens with video output. In short, the kernel manages everything. I won't overload you with examples so you don't get distracted—does the basic role of the kernel make sense so far?

Please respond everyone. Hello? Oh, she disconnected.
*(Student: Brother, I understood. Could you explain a bit more about what "managing" means here?)*
Sure. What is a manager's job? To coordinate everything. Here, the kernel's job is to connect all software-level operations with the hardware so that a proper output is produced. Let me read this definition to make it clearer: "The Linux kernel is the main component of a Linux operating system and is the core interface between a computer's hardware and its processes."

*(Technical interruption: A student got disconnected; instructor adjusts Discord/call permissions so they can rejoin)*
Okay, tell them to join now—I hadn't marked them as trusted, so it blocked them from rejoining. Now they're trusted and can get back in.

Back to the definition: "The Linux kernel is the main component of a Linux operating system and is the core interface between a computer's hardware and its processes." Here, **processes** refer to software-level tasks. For example, this web browser I'm running is software, and underneath it, there are multiple processes running, which I'll show you in a moment.

"It communicates between the two, managing resources as efficiently as possible." When I open a web browser or Discord, what resources are being used? First, the SSD, then RAM, the GPU if needed, and of course, the CPU is always being used.

Look at my system monitor here (`htop`/resource monitor). Look at the CPU cores: deciding which core handles what percentage of the load is the kernel's responsibility. It assigns a specific percentage of load to each CPU core to run tasks and display output to the user. Look at Brave Browser—it has multiple processes running (`proc` is short for process, and `PID` stands for Process ID). There are 386 processes running in total right now, with a few shown at the top here. So the kernel's job is to decide how much RAM, CPU, GPU, and SSD/hard disk resources each application gets to use.

For instance, while running the browser and Discord, my dedicated GPU—an NVIDIA RTX 3050—is being used. Let me open another monitor window (`nvidia-smi`). As for CPU temperature, that's a hardware consequence: the more processes I open as a user, the heavier the load the kernel places on the processor, and just like a person under too much stress, the processor heats up.

Look here: my NVIDIA RTX 3050 is currently using about 15 MB out of 4096 MB (4 GB of VRAM), drawing 14W out of 60W, and showing its current temperature. And look at the processes: a single Brave process (`PID 3231`) is consuming 1.1 GB of RAM, and out of my 24 GB of total RAM, about 9 GB is being used across both browsers. So processes are simply the individual running parts of a software program. Does everyone follow so far?
*(Students: Yes, understood.)*

Okay, let's continue: "The kernel is named because—like a seed inside a hard shell—it exists within the OS and controls all major functions of the hardware, whether it's a phone, laptop, server, or any other kind of computer."

Think about a peanut: it has a hard outer shell, and when you crack it open, the actual seed inside holds all the nutrients and value. Similarly, the kernel sits deep inside the operating system (residing in memory/system files) and controls all core interactions between software and hardware. It comes built into every phone, laptop, server, or computer.

Now let's look at the **four main jobs of the kernel**:

1. **Memory Management**
2. **Process Management**
3. **Device Drivers**
4. **System Calls and Security**

Let's go through each one briefly:

**1. Memory Management:** "Keeps track of how much memory is used to store what, and where." This deals with RAM. When I open Brave Browser, the kernel decides how much RAM to allocate to it—say, 2.5 GB—and keeps track of its usage, expanding or adjusting it if I open more tabs.

**2. Process Management:** "Determines which processes can use the Central Processing Unit (CPU), when, and for how long." Look at all these active processes in RAM—Brave, Konsole, NetworkManager, KDE, etc. To run, they need CPU processing power. The kernel decides which CPU core handles which process, for how long, and whether any background processes keep running after you close an application.

**3. Device Drivers:** "Acts as a mediator or interpreter between hardware and processes." To understand what a driver is, think of a bus. A bus has 40 passengers, a helper, and a driver. Even though you bought a ticket, you aren't allowed to drive the bus yourself—the driver's job is to take all 40 passengers from Dhaka to Chattogram. Similarly, in a computer, we have display drivers, audio drivers, Wi-Fi drivers, etc. When you play a song, the kernel instructs the audio driver to communicate with your speakers or USB headset so you hear the audio. Without an audio driver installed in Linux, you wouldn't be able to record audio or hear anything.

The same applies to Wi-Fi drivers. My laptop has a built-in Wi-Fi driver, plus an Ethernet driver (`enp2s0` for wired connections). If I plug in an external USB Wi-Fi adapter, Linux detects a new device, and once its driver is installed, it knows how to use it. Notice right now that my wireless interface isn't connected, so it doesn't have an IP address assigned yet. And if I have both Ethernet and Wi-Fi active, the kernel manages failover—if I unplug the Ethernet cable, the kernel seamlessly switches over to Wi-Fi within milliseconds so my connection doesn't drop.

**4. System Calls and Security:** Let's look at system calls first: "Receives requests for services from the processes." When I click play on a YouTube video, the browser sends a request (a system call) to the kernel. The kernel processes that request and calls on both the audio driver and video driver to deliver the output to my screen and speakers. (If a driver is incompatible or has a bug, that's when playback fails.)

Does everyone understand these four jobs, or would you like another clear example? Let's ask ChatGPT to generate a clean real-world scenario so it's super easy to remember.

Look at this scenario: Imagine you open **Firefox, VLC, and VS Code** at the same time on Parrot OS. The kernel handles four main responsibilities:

* **Memory Management (The RAM Manager):** Firefox needs 2 GB of RAM, VLC needs 1 GB, and VS Code needs 3 GB. The kernel distributes the RAM and tracks usage—just like a **hotel manager** assigning rooms to guests.
* **Process Management (The Task Scheduler):** Firefox, VLC, and VS Code all need CPU power across your 12 CPU cores (indexed 0 to 11). The kernel decides which app gets CPU time and for how long—just like a **teacher** giving students turns to speak in class so everyone isn't talking over each other.
* **Device Drivers (The Hardware Translator):** When you press a key on your keyboard or play audio, the kernel uses device drivers to communicate with the hardware—just like a **translator** helping two people who speak different languages communicate. You don't speak binary (`0`s and `1`s), so the kernel and drivers translate your keypresses and audio requests into hardware signals.
* **System Calls & Security (The Receptionist):** Suppose VS Code wants to create a `.c` file. It sends a system call to the kernel, which checks permissions before allowing it—just like a **hospital receptionist** checking your appointment and directing you to the right doctor's room (e.g., Room 503 for Neurology) before letting you in.

Security also covers user permissions. Suppose I (`saif`) am the owner of this laptop, and another user (`sayek`) logs in without authorization. When I open Brave Browser, the kernel verifies that `saif` has permission and launches it immediately. If `sayek` tries to open restricted files or apps without permission, the kernel blocks it with `Permission denied` unless I explicitly grant him access.

In one sentence: **"Without the kernel, applications cannot properly access or manage a computer's hardware and system resources."** It is the essential middleman. If the kernel wasn't there, moving your physical mouse wouldn't move the cursor on screen at all.

Where does the kernel sit in the system architecture? There are **three layers**:

1. **Top Layer (User Space):** Applications you run and interact with (Firefox, VS Code, Terminal, processes). They send requests/system calls down to the middle layer.
2. **Middle Layer (The Kernel):** Manages CPU, RAM, drivers, and security, connecting applications to the hardware.
3. **Bottom Layer (Hardware):** Physical components (CPU, RAM, GPU, SSD, keyboard, mouse) that execute tasks and return output.

*(Student asks why learning about the kernel matters)*
As an engineer, understanding how the kernel works under the hood helps you troubleshoot deep system issues later on rather than just memorizing commands blindly.

Now, let's talk about **Linux** itself. Technically, Linux is a kernel, though people commonly refer to Linux-based operating systems simply as "Linux." It is fast, secure, stable, and powers everything from smartphones to servers, cloud platforms, and **IoT (Internet of Things)** devices—like smart TVs, smart thermostats, smartwatches, security cameras, and smart refrigerators that connect to the internet and exchange data.

Who uses Linux? Senior developers, system administrators, and DevOps professionals rely on it because it is reliable and secure for web hosting, networking, automation, scripting, containerization (Docker), and CI/CD pipelines. Best of all, it is **free and open-source**, meaning anyone can customize it and add new features.

Just like Microsoft has different versions of Windows (XP, 7, 8, 10, 11), Linux comes in various **distributions (distros)**—such as Ubuntu, Fedora, Linux Mint, Kali Linux, and Parrot OS—each tailored for different use cases. You can run Linux using:

* **VirtualBox / VMware** (a virtual machine inside your current OS)
* **Dual Boot** (choosing between Windows and Linux at startup)
* **WSL (Windows Subsystem for Linux)** (running a Linux environment directly inside Windows)

Here is a roadmap of the core topics we'll be covering in this course:

* **Linux Basics & Architecture:** History, installation, distributions, environment, and Linux vs. Unix (Linux is Unix-like).
* **Linux File System:** Understanding directories like `/`, `System32` equivalents, etc.
* **Basic & Advanced Commands:** Operating the system via the terminal.
* **File Management & Permissions:** Controlling who can read, write, or execute files.
* **Archiving & Compressing:** Zipping/extracting files (similar to WinRAR/7-Zip on Windows).
* **Package Management:** Installing, updating, and removing software.
* **User & Group Management:** Managing multi-user accounts and access rights.
* **Networking & Services:** Configuring networks and running background services.

In short, everything you can do in Windows, you can do in Linux—except Linux is lightweight, runs smoothly even on older hardware, and offers much stronger security. Later on, we can also look at industry certifications like RHCSA (Red Hat Certified System Administrator).

So Pritha, did everything make sense today, or was it too much at once?
*(Student: Everything made sense, no issues.)*
Great. Since several others stepped away or fell asleep on mute, we'll pause here for today and cover more together next time. *(Casual chat about university admissions and entrance exams).* Alright, that's all for today—you can stop the recording now!