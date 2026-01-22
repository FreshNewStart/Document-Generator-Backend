import puppeteer from "puppeteer";
import fs from "fs";

export default async function generateQuotePdf(quote) {
  /* -------------------------------
     Use public URLs for images and fonts
  -------------------------------- */
  const logoPath =
    "https://raw.githubusercontent.com/FreshNewStart/assets/main/RML-Logo.PNG";
  const bgPath =
    "https://raw.githubusercontent.com/FreshNewStart/assets/main/LogoBackground.PNG";
  const fontLink =
    "https://fonts.googleapis.com/css2?family=Bruno+Ace+SC&family=Lexend:wght@100..900&family=Michroma&family=Montserrat:ital,wght@0,100..900;1,100..900&family=Roboto:ital,wght@0,100..900;1,100..900&family=Russo+One&family=Saira+Stencil+One&display=swap";

  /* -------------------------------
     Load HTML template
  -------------------------------- */
  const htmlTemplatePath = "./templates/quote-pdf.html";
  let html = fs.readFileSync(htmlTemplatePath, "utf-8");

  /* -------------------------------
     Build item rows safely
  -------------------------------- */
  const itemRows = (quote.costBreakdown || [])
    .map(
      (item) => `
        <tr>
          <td>${item.item}</td>
          <td>${item.quantity ?? ""}</td>
          <td>${item.unitPrice ?? ""}</td>
          <td>${Number(item.cost).toFixed(2)}</td>
        </tr>
      `
    )
    .join("");

  /* -------------------------------
     Replace placeholders
  -------------------------------- */
  html = html
    .replace("{{LOGO_PATH}}", logoPath)
    .replace("{{BG_PATH}}", bgPath)
    .replace(
      "{{FONT_PATH}}",
      `<link href="${fontLink}" rel="stylesheet">`
    )
    .replace("{{QUOTE_NUMBER}}", quote.quoteNumber)
    .replace("{{CLIENT_NAME}}", quote.clientName)
    .replace("{{ATTENTION}}", quote.attention)
    .replace("{{EMAIL}}", quote.email)
    .replace("{{DATE}}", new Date(quote.date).toLocaleDateString())
    .replace("{{SUBJECT}}", quote.subject)
    .replace("{{SCOPE_OF_WORKS}}", quote.scopeOfWorks?.enhanced ?? "")
    .replace("{{ITEM_ROWS}}", itemRows)
    .replace("{{SUB_TOTAL}}", quote.subtotal.toFixed(2))
    .replace("{{GRAND_TOTAL}}", quote.grandTotalWithGST.toFixed(2))
    .replace("{{REMARKS}}", quote.remarks?.enhanced ?? "");

  /* -------------------------------
     Launch Puppeteer
  -------------------------------- */
  const browser = await puppeteer.launch({
    headless: "new",
  });

  const page = await browser.newPage();

  // Add the Google Fonts link to the <head>
  await page.setContent(html, { waitUntil: "networkidle0" });

  /* -------------------------------
     Generate PDF
  -------------------------------- */
  const pdfBuffer = await page.pdf({
    format: "A4",
    printBackground: true,
  });

  await browser.close();

  return pdfBuffer;
}
