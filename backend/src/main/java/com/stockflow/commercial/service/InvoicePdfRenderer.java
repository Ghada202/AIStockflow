package com.stockflow.commercial.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.InvoiceItemResponse;
import com.stockflow.commercial.dto.InvoiceResponse;
import com.stockflow.commercial.mapper.InvoiceMapper.CompanySnapshot;
import com.stockflow.commercial.mapper.InvoiceMapper.CustomerSnapshot;
import com.stockflow.exception.BusinessException;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class InvoicePdfRenderer {

    private static final float MARGIN = 38f;
    private static final float WIDTH = PDRectangle.A4.getWidth() - 2 * MARGIN;
    private static final float BOTTOM = 66f;
    private static final int NAVY = 0x182D42;
    private static final int TEAL = 0x087E84;
    private static final int MUTED = 0x4E6272;
    private static final int LINE = 0xDCE5EC;
    private static final int PALE = 0xF2F6F8;
    private static final int WHITE = 0xFFFFFF;
    private static final DateTimeFormatter DATE = DateTimeFormatter
            .ofPattern("dd/MM/yyyy HH:mm", Locale.FRANCE).withZone(ZoneId.of("Africa/Tunis"));

    private final ObjectMapper json;

    public InvoicePdfRenderer(ObjectMapper json) {
        this.json = json;
    }

    public byte[] render(InvoiceResponse invoice) {
        CompanySnapshot company = snapshot(invoice.companySnapshot(), CompanySnapshot.class);
        CustomerSnapshot customer = snapshot(invoice.customerSnapshot(), CustomerSnapshot.class);
        if (company == null || customer == null || company.schemaVersion() != 1 ||
                customer.schemaVersion() != 1 || !"TND".equals(invoice.currency()) ||
                !invoice.currency().equals(company.currency())) {
            throw new BusinessException("Format historique de facture non pris en charge");
        }
        try (PDDocument doc = new PDDocument();
             InputStream font = InvoicePdfRenderer.class.getResourceAsStream("/fonts/DejaVuSans.ttf");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (font == null) throw new IllegalStateException("Police PDF absente");
            PDType0Font typeface = PDType0Font.load(doc, font, true);
            doc.getDocumentInformation().setTitle("Facture " + invoice.invoiceNumber());
            try (Layout layout = new Layout(doc, typeface, invoice)) {
                layout.page();
                layout.party("ÉMETTEUR", company.legalName(),
                        field("Matricule fiscal", company.taxNumber()), company.address(),
                        field("Email", company.email()), field("Téléphone", company.phone()));
                layout.party("CLIENT", customer.name(), field("Code", customer.code()),
                        field("Matricule fiscal", customer.taxNumber()), customer.address());
                for (InvoiceItemResponse line : invoice.items()) layout.item(line);
                layout.totals();
            }
            doc.save(output);
            return output.toByteArray();
        } catch (IllegalArgumentException ex) {
            // Do not silently replace unsupported glyphs in a financial document.
            throw new BusinessException("Caractères ou données non pris en charge par le rendu PDF");
        } catch (IOException ex) {
            throw new IllegalStateException("Impossible de générer la facture PDF", ex);
        }
    }

    private <T> T snapshot(String raw, Class<T> type) {
        try {
            return json.readValue(raw, type);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Snapshot historique illisible", ex);
        }
    }

    private static String field(String label, String value) {
        return value == null || value.isBlank() ? "" : label + " : " + value;
    }

    private static String money(BigDecimal amount) {
        return amount.setScale(3, RoundingMode.UNNECESSARY).toPlainString();
    }

    private static String rate(BigDecimal amount) {
        return amount.stripTrailingZeros().toPlainString() + " %";
    }

    private static String clean(String text) {
        if (text == null) return "";
        StringBuilder b = new StringBuilder();
        text.codePoints().forEach(cp -> {
            byte direction = Character.getDirectionality(cp);
            // The first layout is Latin/LTR only. Reject rather than mis-order names.
            if (direction == Character.DIRECTIONALITY_RIGHT_TO_LEFT ||
                    direction == Character.DIRECTIONALITY_RIGHT_TO_LEFT_ARABIC ||
                    direction == Character.DIRECTIONALITY_RIGHT_TO_LEFT_EMBEDDING ||
                    direction == Character.DIRECTIONALITY_RIGHT_TO_LEFT_OVERRIDE ||
                    direction == Character.DIRECTIONALITY_RIGHT_TO_LEFT_ISOLATE ||
                    direction == Character.DIRECTIONALITY_LEFT_TO_RIGHT_OVERRIDE ||
                    Character.getType(cp) == Character.FORMAT) {
                throw new IllegalArgumentException("RTL text requires a dedicated renderer");
            }
            b.appendCodePoint(Character.isISOControl(cp) || Character.isWhitespace(cp) ? ' ' : cp);
        });
        return b.toString().strip();
    }

    private static final class Layout implements AutoCloseable {
        private final PDDocument doc;
        private final PDType0Font font;
        private final InvoiceResponse invoice;
        private PDPageContentStream cs;
        private float y;
        private int page;
        private boolean tableStarted;

        Layout(PDDocument doc, PDType0Font font, InvoiceResponse invoice) {
            this.doc = doc;
            this.font = font;
            this.invoice = invoice;
        }

        private void page() throws IOException {
            close();
            PDPage sheet = new PDPage(PDRectangle.A4);
            doc.addPage(sheet);
            cs = new PDPageContentStream(doc, sheet);
            page++;
            tableStarted = false;
            float top = PDRectangle.A4.getHeight();
            fill(MARGIN, top - 108, WIDTH, 70, NAVY);
            text("FACTURE", MARGIN + 13, top - 63, 20, WHITE);
            fit(invoice.invoiceNumber(), MARGIN + 13, top - 88, WIDTH - 26, 12, WHITE, false);
            y = top - 128;
            text("Date : " + DATE.format(invoice.issuedAt()) + "  |  Vente n° " + invoice.salesOrderId(),
                    MARGIN, y, 10, MUTED);
            y -= 26;
            text("StockFlow  |  " + invoice.currency(), MARGIN, 36, 9, MUTED);
            fit("Page " + page, MARGIN + WIDTH - 70, 36, 70, 9, MUTED, true);
        }

        private void ensure(float height) throws IOException {
            if (y - height < BOTTOM) page();
        }

        private void party(String label, String name, String... details) throws IOException {
            List<String> lines = new ArrayList<>(wrap(name, WIDTH - 20, 12));
            int nameLines = lines.size();
            for (String value : details) {
                if (value != null && !value.isBlank()) lines.addAll(wrap(value, WIDTH - 20, 10));
            }
            float h = 28 + 15 * lines.size();
            ensure(h + 8);
            fill(MARGIN, y - h, WIDTH, h, PALE);
            text(label, MARGIN + 10, y - 16, 9, TEAL);
            float row = y - 32;
            for (int i = 0; i < lines.size(); i++) {
                text(lines.get(i), MARGIN + 10, row, i < nameLines ? 12 : 10, NAVY);
                row -= 15;
            }
            y -= h + 12;
        }

        private void tableHeader() throws IOException {
            tableStarted = true;
            fill(MARGIN, y - 24, WIDTH, 24, TEAL);
            text("Désignation / Prix unitaire", MARGIN + 6, y - 16, 9, WHITE);
            fit("Qté", MARGIN + 212, y - 16, 33, 9, WHITE, true);
            fit("HT", MARGIN + 250, y - 16, 82, 9, WHITE, true);
            fit("TVA", MARGIN + 337, y - 16, 82, 9, WHITE, true);
            fit("TTC", MARGIN + 424, y - 16, WIDTH - 430, 9, WHITE, true);
            y -= 24;
        }

        private void item(InvoiceItemResponse line) throws IOException {
            List<String> name = wrap(line.productName(), 203, 11);
            List<String> sku = wrap("Réf. " + line.productSku(), 203, 9);
            List<String> prices = wrap("PU " + money(line.unitPrice()) + " | Rem. " +
                    rate(line.discountRate()) + " | TVA " + rate(line.taxRate()), 203, 9);
            float h = 18 + 14 * (name.size() + sku.size() + prices.size());
            if (!tableStarted) {
                ensure(h + 24);
                tableHeader();
            } else if (y - h < BOTTOM) {
                page();
                tableHeader();
            }
            float row = y - 15;
            for (String v : name) { text(v, MARGIN + 6, row, 11, NAVY); row -= 14; }
            for (String v : sku) { text(v, MARGIN + 6, row, 9, MUTED); row -= 14; }
            for (String v : prices) { text(v, MARGIN + 6, row, 9, MUTED); row -= 14; }
            fit(String.valueOf(line.quantity()), MARGIN + 212, y - 15, 33, 9, NAVY, true);
            fit(money(line.lineHt()), MARGIN + 250, y - 15, 82, 10, NAVY, true);
            fit(money(line.lineTax()), MARGIN + 337, y - 15, 82, 10, NAVY, true);
            fit(money(line.lineTtc()), MARGIN + 424, y - 15, WIDTH - 430, 10, NAVY, true);
            y -= h;
            colorStroke(LINE);
            cs.moveTo(MARGIN, y);
            cs.lineTo(MARGIN + WIDTH, y);
            cs.stroke();
        }

        private void totals() throws IOException {
            ensure(165);
            y -= 18;
            amount("Total HT", invoice.totalHt(), false);
            amount("Total TVA", invoice.totalTax(), false);
            fill(MARGIN + 235, y - 20, WIDTH - 235, 25, TEAL);
            amount("TOTAL TTC", invoice.totalTtc(), true);
            amount("Montant réglé", invoice.paidAmount(), false);
            amount("Reste à payer", invoice.remainingAmount(), false);
            String status = switch (invoice.paymentStatus()) {
                case PAID -> "Payée";
                case PARTIALLY_PAID -> "Partiellement payée";
                case UNPAID -> "Non payée";
            };
            text("État du paiement à la consultation : " + status, MARGIN, y - 10, 9, MUTED);
        }

        private void amount(String label, BigDecimal value, boolean highlight) throws IOException {
            int color = highlight ? WHITE : NAVY;
            text(label, MARGIN + 242, y - 9, 10, color);
            fit(money(value) + " " + invoice.currency(), MARGIN + 366, y - 9,
                    WIDTH - 374, 11, color, true);
            y -= 22;
        }

        private List<String> wrap(String input, float width, float size) throws IOException {
            String value = clean(input);
            List<String> out = new ArrayList<>();
            StringBuilder line = new StringBuilder();
            for (String word : value.split(" +")) {
                if (word.isEmpty()) continue;
                String candidate = line.isEmpty() ? word : line + " " + word;
                if (length(candidate, size) <= width) {
                    line.setLength(0);
                    line.append(candidate);
                    continue;
                }
                if (!line.isEmpty()) { out.add(line.toString()); line.setLength(0); }
                for (int cp : word.codePoints().toArray()) {
                    String piece = new String(Character.toChars(cp));
                    if (!line.isEmpty() && length(line + piece, size) > width) {
                        out.add(line.toString()); line.setLength(0);
                    }
                    line.append(piece);
                }
            }
            if (!line.isEmpty()) out.add(line.toString());
            if (out.isEmpty()) out.add("");
            return out;
        }

        private float length(String text, float size) throws IOException {
            return font.getStringWidth(text) / 1000 * size;
        }

        private void fit(String text, float x, float top, float width, float size, int color, boolean right)
                throws IOException {
            String value = clean(text);
            float measured = length(value, size);
            if (measured > width) size *= width / measured;
            text(value, right ? x + width - length(value, size) : x, top, size, color);
        }

        private void text(String text, float x, float top, float size, int color) throws IOException {
            String value = clean(text);
            if (value.isEmpty()) return;
            colorFill(color);
            cs.beginText();
            cs.setFont(font, size);
            cs.newLineAtOffset(x, top);
            cs.showText(value);
            cs.endText();
        }

        private void fill(float x, float y, float width, float height, int color) throws IOException {
            colorFill(color);
            cs.addRect(x, y, width, height);
            cs.fill();
        }

        private void colorFill(int color) throws IOException {
            cs.setNonStrokingColor(((color >> 16) & 255) / 255f, ((color >> 8) & 255) / 255f, (color & 255) / 255f);
        }

        private void colorStroke(int color) throws IOException {
            cs.setStrokingColor(((color >> 16) & 255) / 255f, ((color >> 8) & 255) / 255f, (color & 255) / 255f);
        }

        @Override public void close() throws IOException {
            if (cs != null) { PDPageContentStream stream = cs; cs = null; stream.close(); }
        }
    }
}
