export const COMMANDS: Record<string, { description: string; execute: () => string[] }> = {
  neofetch: {
    description: "Display system overview & core stats",
    execute: () => [
      "     ⣤⠤⣄           guest@portfolio",
      "    ⢰⡇⠀⠹⢦⡤⢤⣄      ----------------",
      " ⢠⡴⠞⠋⠀⠀⠀⠀⠀⢀⡾      OS: Arch Linux x86_64 / Windows Terminal",
      " ⠘⢧⣄⡀⠀⠀⠀⠀⠀⢻       Host: Systems & Backend Developer",
      "    ⣿⠀⠀  ⣀⣀⣀⣱     Kernel: Node.js / Express / Python",
      "  ⠀⠀⢿⣤⠶⠋          Database: MongoDB, SQL, PostgreSQL, Mongoose",
      "                   Focus: Systems, CLI Tools, Virtualization & Docker",
      "                   Frontend: MERN / Next.js (Learning/Building)",
      "                   Uptime: Open for Full-Time & Freelance Roles",
      "                   Shell: zsh",
    ],
  },

  about: {
    description: "A quick rundown on who I am",
    execute: () => [
      "--- ABOUT ME ---",
      "I am a Systems and Backend Developer who mostly lives in the terminal.",
      "",
      "• Core Stack: MongoDB, Mongoose, Express, Node.js, and Python.",
      "• Systems & CLI: Heavy experience with Windows Terminal, Linux (intermediate/advanced CLI),",
      "  and heavy use of virtualization. Currently diving deep into Docker & building native CLI tools.",
      "• Frontend: Solid with MERN, currently sharpening my Next.js / React skills by building",
      "  things like this very terminal portfolio.",
      "",
      "I prefer backend pipelines, system utilities, and data analytics over designing buttons all day.",
    ],
  },

  skills: {
    description: "List technical skills and tooling",
    execute: () => [
      "--- TECHNICAL SKILLS ---",
      "[Backend]        Node.js, Express, Python, REST APIs",
      "[Database]       MongoDB, Mongoose, Data Analytics",
      "[Systems/DevOps] Linux CLI, Windows Terminal, Virtualization, Docker (Learning)",
      "[Frontend]       JavaScript (ES6+), React, Next.js, HTML5/CSS3, Tailwind CSS",
      "[Tooling]        Git, Bash/Zsh, Vim, Postman",
    ],
  },

  projects: {
    description: "View highlighted projects",
    execute: () => [
      "--- FEATURED PROJECTS ---",
      "WIP",
      "Type 'cd projects' to know more!",
    ],
  },

  contact: {
    description: "How to reach me",
    execute: () => [
      "--- CONTACT / LINKS ---",
      "• Email:    gopikajinoj@gmail.com",
      "• GitHub:   https://github.com/urichils",
      "• LinkedIn: https://linkedin.com/in/gopika-jinoj",
    ],
  },

  help: {
    description: "List all available commands",
    execute: () => [
      "AVAILABLE COMMANDS:",
      ...Object.keys(COMMANDS).map(
        (key) => `  ${key.padEnd(12)} - ${COMMANDS[key].description}`
      ),
      "  clear        - Clear the terminal screen",
    ],
  },
};