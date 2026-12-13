# naturekonnect website

A simple site with a photo gallery, stories and an About page. You add photos and write stories from a private admin page at `yoursite.com/admin`.

## What's in the folder

- `index.html`, `gallery.html`, `stories.html`, `about.html`: the pages
- `style.css`, `app.js`: the look and the code that shows your content
- `content/`: your photos list, stories and About text (the admin page edits these)
- `images/uploads/`: your uploaded photos
- `admin/`: the private editing page

## Put it online with GitHub Pages (free)

1. Create an account at github.com.
2. Create a **public** repository named `your-username.github.io`.
3. In `admin/config.yml`, change the `repo:` line to `your-username/your-username.github.io`.
4. Choose **Add file, then Upload files**, drag in everything inside this folder, and commit.
5. Go to **Settings, then Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
6. After a few minutes, open `https://your-username.github.io`.

## Log in to the admin page

1. Open `https://your-username.github.io/admin/`.
2. Choose **Sign In with Token** and follow the link to create a GitHub token.
3. Give the token access to this repository only, with **Contents: Read and write**.
4. Copy the token and paste it into the box. Treat it like a password.

## Using the admin page
- **Photos**: open Photos, click **Add photos**, upload an image, pick a category, add a title, caption and date, then Publish. To change the big home page image, open About me and choose a "Home page wide photo".
- **Stories**: open Stories, click **Add stories**, write your story, then Publish.
- **About me**: change your introduction, add a portrait and your Instagram link.
- After you press Publish, the site updates in about a minute.

## Tips
- Resize big photos before uploading (around 2000 pixels on the long side is plenty) so the site loads quickly.
- Fill in the "Description for screen readers" box when you can. It helps visitors who can't see the image.
- Only someone with access to your GitHub repository can edit the site.

## Trying it on your own computer
Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. (Opening the HTML files by double-clicking won't work because the site loads its content from files.)
