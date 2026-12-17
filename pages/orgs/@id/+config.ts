// `fullscreen` overrides the `content` style this inherits from `pages/orgs`:
// the page renders `ContentPage` itself so the header trail can carry the
// organization's name, which only its own fetch knows. Without this override
// the layout would render a second header above that one.
export default {
  title: "Organization",
  pageStyle: "fullscreen",
};
