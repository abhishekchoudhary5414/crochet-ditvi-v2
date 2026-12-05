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

function loadCss(): string {
    if (cachedCss) return cachedCss;

    const globalPath = path.join(/* turbopackIgnore: true */ ROOT, 'src', 'app', 'globals.css');
    const emailCssPath = path.join(/* turbopackIgnore: true */ ROOT, 'src', 'lib', 'email.css');

    const tokens = new Map<string, string>();
    for (const m of readFile(globalPath).matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{3,8})\s*;/gi)) {
        if (!tokens.has(m[1])) tokens.set(m[1], m[2]); // first definition wins (the light theme)
    }

    const emailCss = readFile(emailCssPath).replace(/\/\*[\s\S]*?\*\//g, '');
    cachedCss = emailCss.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
        const value = tokens.get(name);
        if (!value) throw new Error(`Email theme: --${name} is not defined in globals.css`);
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