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
const EMAIL_CSS = process.env.EMAIL_CSS_PATH || 'src/lib/email.css';
const GLOBAL_CSS_CANDIDATES = [
    process.env.EMAIL_GLOBAL_CSS,
    'src/app/global.css',
    'src/app/globals.css',
    'src/styles/global.css',
    'src/styles/globals.css',
    'app/global.css',
    'app/globals.css',
].filter((p): p is string => Boolean(p));

const EMAIL_CSS_CANDIDATES = [
    process.env.EMAIL_CSS_PATH,
    'src/lib/email.css',
    'src/lib/email/email.css',
].filter((p): p is string => Boolean(p));

let cachedCss: string | null = null;

const readFile = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function loadCss(): string {
    if (cachedCss) return cachedCss;

    const globalPath = GLOBAL_CSS_CANDIDATES.find((p) => fs.existsSync(path.join(ROOT, p)));
    if (!globalPath) throw new Error(`Email theme: global.css not found. Set EMAIL_GLOBAL_CSS to its path. Looked in: ${GLOBAL_CSS_CANDIDATES.join(', ')}`);

    const tokens = new Map<string, string>();
    for (const m of readFile(globalPath).matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{3,8})\s*;/gi)) {
        if (!tokens.has(m[1])) tokens.set(m[1], m[2]); // first definition wins (the light theme)
    }

    const emailCssPath = EMAIL_CSS_CANDIDATES.find((p) => fs.existsSync(path.join(ROOT, p)));
    if (!emailCssPath) {
        throw new Error(`Email theme: email.css not found. Set EMAIL_CSS_PATH to its path. Looked in: ${EMAIL_CSS_CANDIDATES.join(', ')}`);
    }

    const emailCss = readFile(emailCssPath).replace(/\/\*[\s\S]*?\*\//g, '');
    cachedCss = emailCss.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
        const value = tokens.get(name);
        if (!value) throw new Error(`Email theme: --${name} is not defined in ${globalPath}`);
        return value;
    });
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