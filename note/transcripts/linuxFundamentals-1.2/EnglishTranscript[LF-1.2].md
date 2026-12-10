# Kali Linux 1st Class Part 02 (002)

**Source:** [https://www.youtube.com/watch?v=eeh2nRRMKLc](https://www.youtube.com/watch?v=eeh2nRRMKLc)

## Transcript

Look—when I run `ls` here, it displays the exact same files and icons as in the File Manager: `EFI`, `grub`, `grub-background.png`, and so on. Everything is right here.

For normal users who prefer navigating through the graphical File Manager, that works fine. However, when you compromise or hack into a remote machine, you won't have a graphical File Manager to click around in. Once you grab a shell on that target, you have to navigate using the terminal (in Linux) or CMD / PowerShell (in Windows). Even after gaining root access, you typically won't have a GUI, so mastering the command line is essential.

*(Student asks: Can we open files from the terminal?)*
Yes, you can do everything from the terminal! I'll show you around 15 essential commands today. So far, we've covered the first two: `cd` and `ls`.

Next is **`pwd`** (*Print Working Directory*). In Linux, folders are called "directories." Running `pwd` shows your exact current location in the file system—for example, `/boot`, meaning I am currently inside the `boot` directory.

Now, if I type **`cd ..`** (note the space between `cd` and `..`—if you type `cd..` without a space, Linux will throw `command not found`), it moves me one directory backward. Since I was in `/boot`, running `cd ..` brings me back up to `/`, the root directory. Running `ls` here lists all the top-level folders again, and running `cd boot` takes me right back into `/boot`.

Let's practice: if I want to go into `/var`, I type `cd var`. Once inside `/var`, if I want to see its contents, I run `ls`. And whenever you lose track of where you are while navigating a machine—especially during a pentest—you run `pwd` to print the full directory path of your current location.

Now that we understand `ls`, `cd`, and `pwd`, let's create a new directory using **`mkdir`** (*Make Directory*). Suppose I'm in `/home` and want to create a folder named `saif` by running `mkdir saif`. Look: it throws `mkdir: cannot create directory ‘saif’: Permission denied`.

Whenever you see **`Permission denied`**, it means you don't have root or administrator privileges for that location—just like when Windows asks you to "Run as Administrator" to modify protected folders on the `C:` drive.

To get administrative privileges, we run **`sudo su`** (*Superuser Do / Switch User*) and enter our login password (note that for security, Linux doesn't display characters or dots while you type your password). Before running `sudo su`, my prompt showed `red@parrot` (normal user). After entering my password, it changes to `root@parrot` (root/admin user). Now, running `mkdir saif` succeeds immediately!

Next, suppose I create an empty folder named `ab` (`mkdir ab`), and then realize I created it by mistake and want to delete it. For an empty directory, we use **`rmdir`** (*Remove Directory*): `rmdir ab`. Running `ls` confirms `ab` is gone. Also remember: whenever you want to enter any folder, you must put `cd` before the folder name—typing the folder name alone won't work.

*(Discussion between instructor and co-host on why CLI mastery matters)*
You have to master the CLI—both Linux Terminal and Windows CMD/PowerShell—to be effective in cybersecurity. A graphical interface consumes heavy system resources and requires full remote desktop access (like TeamViewer, AnyDesk, or RDP). In real-world attacks, incident response, or even Windows Boot Repair mode, you often only get a command-line shell, so knowing how to do everything via text commands is mandatory.

Now let's talk about exiting root mode and the terminal. If you are logged in as `root` and type **`exit`**, it logs you out of the root session and drops you back to your normal user (`red@parrot`). Typing `exit` a second time closes the terminal window completely.

Notice that when you first open a terminal as a normal user, your prompt shows the tilde symbol (`~`) instead of spelling out `/home/red`. That tilde (`~`) is shorthand indicating you are currently inside your personal home directory (`/home/red`), which contains default folders like `Desktop`, `Downloads`, `Documents`, `Music`, `Pictures`, `Templates`, `Videos`, and `snap`—just like your user profile folders in Windows.

*(Instructor switches terminal color profile from transparent/custom background to the default Parrot dark profile so text is easier for students to read.)*
There—that's much cleaner and easier to read now!

If you run `ls` inside an empty folder, nothing is listed, which simply means the directory has no files in it yet.

Now, how do we create a file—like a `.txt` text file—without using `mkdir` (which only makes folders)? We use the **`touch`** command:

```bash
touch ab.txt

```

You specify `touch`, a space, and the filename including its extension (such as `.txt` or `.pdf`). Note that if you try creating a file inside another user's folder or a protected directory, you'll get `Permission denied` unless you switch to `root` (`sudo su`). Inside your own user home directory (`~`), however, you own the space and can create or delete files freely without needing `sudo`.

Once `ab.txt` is created, how do we view or edit its contents? There are three common commands/tools for text files in Linux:

1. **`cat`** (*concatenate*): Displays the contents of a file directly inside the terminal.
2. **`vim`**: A powerful terminal-based text editor.
3. **`nano` / `mousepad**`: Simpler text editors (`mousepad` is a GUI text editor similar to Windows Notepad).

If I run `cat ab.txt` right now, nothing appears because the file is completely empty. Let's write text into it directly from the terminal using the **`echo`** command:

```bash
echo "Saif is a boy" > ab.txt

```

Using a **single greater-than sign (`>`)** writes that text into the file. When I run `cat ab.txt` now, it prints `Saif is a boy`.

What if I want to add a second line without erasing the first line? I use a **double greater-than sign (`>>`)** to append:

```bash
echo "Pritha is a girl" >> ab.txt

```

Now `cat ab.txt` shows both lines! Be careful: if you accidentally use a **single `>**` on a file that already has text (for example, `echo "Ashraf is a boy" > ab.txt`), it **overwrites** the entire file and replaces everything that was there before. Always use `>` for the first write/overwrite, and `>>` to append new lines. (We are using the **Bash** shell here, which handles these redirection operators.)

To delete files, we use **`rm`** (*remove*):

```bash
rm ab.txt

```

Remember the difference: `rmdir` only removes empty directories, whereas `rm` removes files (and can remove non-empty directories when used with flags, which we'll cover later).

Finally, let's look at **multi-step directory navigation** using relative and absolute paths:

* Suppose I am deep inside `/home/red/ctf` (verified via `pwd`) and want to jump back **two** directories at once to `/home`. Instead of typing `cd ..` twice, I can chain them:
```bash
cd ../..

```


* If I want to jump **three** levels back from `/home/red/ctf` all the way to the root directory (`/`), I chain three levels:
```bash
cd ../../..

```


* Conversely, to jump straight from `/` back into `/home/red/ctf` in a single line, I type the full path:
```bash
cd /home/red/ctf

```


*Pro tip:* You don't have to type full folder names manually—type the first letter or two and press the **`Tab`** key on your keyboard to auto-complete directory and file names!

Let's do a quick recap of all the commands we learned today:

* **`ls`**: List files and directories in the current folder.
* **`cd <folder>`**: Change directory (enter a folder).
* **`cd ..`**: Move one directory backward (use `cd ../..` to move back multiple levels).
* **`pwd`**: Print Working Directory (shows your current full path).
* **`mkdir <name>`**: Create a new empty directory (no file extension needed).
* **`rmdir <name>`**: Delete an empty directory.
* **`touch <file.ext>`**: Create a new empty file (e.g., `touch ab.txt`).
* **`cat <file>`**: Display the contents of a file in the terminal.
* **`echo "text" > <file>`**: Write text to a file (overwrites existing content).
* **`echo "text" >> <file>`**: Append text to a new line in a file without overwriting.
* **`mousepad <file>`** (or `nano` / `vim`): Open a file in a text editor (remember to hit `Enter` for a new line and `Ctrl+S` to save).
* **`rm <file>`**: Delete a file.
* **`sudo su`**: Switch to the root (superuser/admin) account to bypass `Permission denied` errors.
* **`exit`**: Exit root mode back to normal user, or close the terminal.
* **`clear` / `history**`: Clear the terminal screen or view previously run commands.

We've already gone a bit past our one-hour mark! Rather than assigning written homework, I'll have you practice these commands live in front of me at the start of tomorrow's class so we can troubleshoot any mistakes together. Review the recording if needed—see you all next class!