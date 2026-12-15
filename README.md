# Paper & Batch

## Production deployment

Push reviewed static site changes to main. The cPanel job polls the public main branch every five minutes. It publishes supported site files, leaves hosting configuration alone and stops on conflicting manual edits. Keep the public site in Git and use lowercase file extensions. Removed or renamed files need separate cleanup on the server.

Check paper-sync.log in the private hosting home for the last run and paper-deploy/live.json for the deployed revision. To roll back a change, revert the commit on main and verify the next deployment.

## Add another post

1. Copy `avery-5160-canva-template/index.html` to `your-post-slug/index.html`.
2. Replace the title, description, Open Graph tags, BlogPosting JSON-LD, heading, article text, and download links.
3. Put new downloads in `downloads/` and add a new article card to `index.html`.
4. Commit, push and verify the live page after deployment.
