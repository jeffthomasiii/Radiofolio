# Radiofolio
A mobile-first radio inventory and programming reference application for managing radios, assigned programs, channel information, and programming status across GMRS, amateur radio, and other radio services.

## Radiofolio 0.1 preview

Run `npm ci` and `npm run dev` with Node 24. Use `npm run build` for a self-contained dist/index.html.

Choose a status to filter the inventory. Open a radio to assign a program and record manual confirmation. Import a replacement under the same exact program name to flag previously confirmed units. Each replacement counts as a new revision even if the contents are identical. No previous channel lists are saved.

The first import replaces the fictional demo. Inventory requires Device_ID and Model. Optional columns include Service, Quantity and Program. Quantities above one create numbered units. Channel lists use Location, Name and Frequency or Memory, Display_Name and RX_MHz. Use structured CSV, delimited text or the first worksheet of an XLSX file. A program file should contain one program with unique slots.

This preview uses browser local storage. Keep source files and avoid real sensitive data in testing. Do not commit private files. No cloud sync, hardware verification, channel editing or radio write functionality.

## Publishing to GitHub Pages

Pages serves the repository root on main. Edit the application in src/ and run `npm run pages` before committing changes. Commit the generated root index.html with the source changes. The generated page includes the compiled JavaScript, styles and fonts for hosting under /Radiofolio/. Never copy the development entry point from src/ directly to the site root.
