export type DirectoryMap = {
  [path: string]: {
    files: string[];
    description?: string;
  };
};

export const FileSystem: DirectoryMap = {
  "~": {
    files: ["README.md", "about.txt", "skills.json"],
  },
  "~/projects": {
    files: ["blog-website.md", "vitrine.md", "ecommerce.md"],
  },
  "~/contact": {
    files: ["email.txt", "github.txt", "linkedin.txt"],
  },
};