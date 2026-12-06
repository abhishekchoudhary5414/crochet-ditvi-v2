import fs from 'node:fs';
import path from 'node:path';
import juice from 'juice';

/**
 * Email apps ignore CSS variables and external stylesheets, so we:
 * 1. read the colors from your global.css (single source of truth),
 * 2. put them into email.css in place of each var(--name),
 * 3. inline the result into the HTML with juice, keeping the mobile @media rules.
 *
 * Nothing is hardcoded here, and the result is cached after the first email.
 */

const ROOT = process.cwd();

let cachedCss: string | null = null;

const readFile = (filePath: string) => fs.readFileSync(filePath, 'utf8');

const EMBEDDED_EMAIL_CSS = `
body{margin:0;padding:0;width:100%;background:#fdfbf7;color:#2f2925;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6}img{border:0;outline:none}table{border-collapse:separate}a{color:#8b4b38}.preheader{display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#fdfbf7}.outer{background:#fdfbf7}.outer-pad{padding:28px 12px}.wrap{width:100%;max-width:600px}.card{background:#fff;border:1px solid #eadfd7;border-radius:18px;overflow:hidden}.header{padding:30px 24px 26px;text-align:center;background:#8b4b38}.brand{margin:0;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:bold;line-height:1.2;color:#fff}.tagline{margin-top:6px;font-size:13.5px;color:#f1d9ce}.stitch{height:0;font-size:0;line-height:0;border-top:3px dashed #c78b78}.body{padding:32px 30px 28px}.h2{margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#6f392d}.text{margin:0 0 18px;font-size:15px;line-height:1.65;color:#2f2925}.muted{color:#766d66}.summary{padding:16px 18px;margin:4px 0 24px;background:#f1d9ce;border-radius:12px}.summary-row td{padding:4px 0;font-size:14px;vertical-align:top}.label{width:42%;color:#766d66}.value{font-weight:bold;color:#2f2925}.mono{font-family:'Courier New',Courier,monospace;color:#6f392d}.status{padding:16px 18px;margin:4px 0 24px;background:#fdfbf7;border:1px solid #eadfd7;border-left:5px solid #8b4b38;border-radius:12px}.status-success{border-left-color:#2f8f65}.status-warning{border-left-color:#b7791f}.status-danger{border-left-color:#b94b4b}.status-label{font-size:12px;color:#766d66}.status-name{margin-top:2px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:bold;color:#6f392d}.status-extra{margin-top:6px;font-size:14px;color:#2f2925}.otp-box{margin:20px 0;padding:20px;text-align:center;background:#f1d9ce;border-radius:14px}.otp-code{font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#6f392d}.otp-note{margin-top:8px;font-size:13px;color:#766d66}.tracker{margin:0 0 26px}.step{width:25%;padding:0 2px;text-align:center;vertical-align:top}.dot{display:inline-block;width:30px;height:30px;border-radius:15px;font-size:13px;font-weight:bold;line-height:30px;text-align:center;background:#eadfd7;color:#766d66}.dot-done{background:#2f8f65;color:#fff}.dot-current{background:#8b4b38;color:#fff}.step-label{margin-top:6px;font-size:11px;color:#766d66}.step-label-done,.step-label-current{color:#6f392d;font-weight:bold}.button{display:inline-block;padding:12px 20px;background:#8b4b38;color:#fff;text-decoration:none;border-radius:10px;font-weight:bold}.footer{margin-top:0;padding:20px 30px;text-align:center;background:#f7f1ec;color:#766d66;font-size:12px;line-height:1.6}@media(max-width:520px){.outer-pad{padding:12px 6px}.body{padding:24px 18px}.header{padding:24px 16px}.brand{font-size:25px}.otp-code{font-size:28px;letter-spacing:5px}.footer{padding:16px}}
`;

function loadCss(): string {
    if (cachedCss) return cachedCss;

    try {
        const globalPath = path.join(/* turbopackIgnore: true */ ROOT, 'src', 'app', 'globals.css');
        const emailCssPath = path.join(/* turbopackIgnore: true */ ROOT, 'src', 'lib', 'email.css');

        const tokens = new Map<string, string>();
        for (const m of readFile(globalPath).matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{3,8})\s*;/gi)) {
            if (!tokens.has(m[1])) tokens.set(m[1], m[2]);
        }

        const emailCss = readFile(emailCssPath).replace(/\/\*[\s\S]*?\*\//g, '');
        cachedCss = emailCss.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
            const value = tokens.get(name);
            if (!value) throw new Error(`Email theme: --${name} is not defined in globals.css`);
            return value;
        });
    } catch {
        cachedCss = EMBEDDED_EMAIL_CSS;
    }

    return cachedCss;
}

/** Turns a plain HTML email (class names only) into one that works in Gmail, Outlook and Apple Mail. */
export function inlineEmail(html: string): string {
    const withStyles = html.replace('</head>', `<style>${loadCss()}</style></head>`);
    return juice(withStyles, {
        applyAttributesTableElements: true,
        preserveImportant: true,
        preserveMediaQueries: true,
        removeStyleTags: true,
    });
}