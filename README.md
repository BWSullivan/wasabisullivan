This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

Use Node.js 26. If you use nvm, run `nvm install` and `nvm use` from the project directory. Run `npm ci` to install the locked dependencies.

Start the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Publishing photos

1. Create a **top-level Cloudinary folder ending in a four-digit year**, such as `BigIsland2027` or `Big Island 2027`. This naming convention publishes the folder as an album. Keep drafts in folders without a year suffix.
2. Upload public, full-resolution photos directly into the folder. The first visit each minute checks for new albums. Changes to photos in existing albums can take an additional page refresh.
3. Optionally set the `alt` contextual field on each photo to describe it for screen readers.

The example above appears as **Big Island 2027** at `/gallery/big-island-2027` and joins the homepage rotation automatically. The site skips empty folders and restricted images. Existing albums keep their custom titles, descriptions and links through [`app/photography.ts`](app/photography.ts). The site supports both [Cloudinary folder modes](https://cloudinary.com/documentation/folder_modes).

**Gear** and **Details** use the uploaded file’s camera settings. Set the optional `camera` or `lens` contextual field in Cloudinary to supply or correct a name, such as `Kyoei 35mm`. Selecting equipment loads matches across albums in batches. The first lookup may make one Admin API request per uncached photo. Settings are cached for 24 hours per version of the original.

**Share this view** links to the original album and records the visible part of the photo. Open the link to see that framing or press **Fit** to see the whole picture. The viewer also supports full-resolution downloads and 1:1 zoom.

To load galleries locally, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in your ignored `.env.local` file. A `CLOUDINARY_URL` connection string also works. Keep these values server-side.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
