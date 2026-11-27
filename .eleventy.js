/* eslint-env node */

"use strict";

/**
 * Convert heading text into a slug suitable for use as a fragment identifier.
 * @param {String} text - The plain text content of a heading.
 * @return {String} A lower-cased, hyphen-separated slug.
 */
const slugify = function (text) {
    return text.normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
};

/**
 * markdown-it plugin assigning a unique `id` to every heading which lacks one, so that headings may be targeted
 * by fragment URLs. Ids supplied explicitly (e.g. via markdown-it-attrs `{#id}`) are preserved.
 * @param {Object} md - The markdown-it instance to be extended.
 */
const headingAnchors = function (md) {
    md.core.ruler.push("heading_anchors", function (state) {
        const used = {};
        const tokens = state.tokens;
        tokens.forEach(function (token, i) {
            if (token.type === "heading_open") {
                const existing = token.attrGet("id");
                if (existing) {
                    used[existing] = true;
                } else {
                    const inline = tokens[i + 1];
                    const base = slugify(inline?.children
                        ? inline.children.filter(child => child.type === "text" || child.type === "code_inline")
                            .map(child => child.content).join("")
                        : inline?.content ?? "") || "section";
                    let slug = base;
                    let suffix = 1;
                    while (used[slug]) {
                        slug = base + "-" + suffix;
                        ++suffix;
                    }
                    used[slug] = true;
                    token.attrSet("id", slug);
                }
            }
        });
    });
};

module.exports = function (eleventyConfig) {

    const md = require("markdown-it")();
    const markdownItAttrs = require("markdown-it-attrs");
    const mdLib = md.use(markdownItAttrs).use(headingAnchors);

    eleventyConfig.setLibrary("md", mdLib);

    eleventyConfig.addPassthroughCopy("src/style.css");
    eleventyConfig.addPassthroughCopy("src/images");
    eleventyConfig.addPassthroughCopy("src/css");
    eleventyConfig.addPassthroughCopy("src/fonts");

    eleventyConfig.addPassthroughCopy("papers");
    eleventyConfig.addPassthroughCopy("theses");

    return {
        passthroughFileCopy: true,
        markdownTemplateEngine: "njk",
        dir: {
            input: "src",
            includes: "_includes",
            data: "_data",
            output: "docs"
        }
    };
};
