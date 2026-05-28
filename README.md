# PrintBox

PrintBox is a responsive static website for an online printing service. The project includes a product catalog, portfolio gallery, product configurator, cart flow, checkout form validation, and contact pages.

## Features

- Responsive multi-page layout
- Product catalog with search and category filters
- Portfolio grid with category filters and image preview modal
- Product configurator with dynamic price calculation
- Cart stored in `localStorage`
- Checkout summary and form validation
- Organized assets, semantic HTML, and accessible labels

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Local static assets

## Project Structure

```text
.
├── assets
│   ├── css
│   │   ├── base.css
│   │   ├── components.css
│   │   ├── layout.css
│   │   ├── main.css
│   │   └── responsive.css
│   ├── favicon
│   ├── images
│   │   ├── about
│   │   ├── icons
│   │   ├── portfolio
│   │   └── products
│   └── js
│       └── app.js
├── index.html
├── products.html
├── portfolio.html
├── about.html
├── contacts.html
├── checkout.html
└── product-*.html
```

## Run Locally

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

## Notes

This is a portfolio project built without frameworks to demonstrate core frontend skills: semantic markup, responsive layout, DOM manipulation, local state, and clean file organization.
