import { Factor } from "@/app/form";
import { Item } from "@/components/add-item-modal";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { SQLiteDatabase } from "expo-sqlite";

const GREEN = "#3f9b0b";
const LIGHT_GREEN = "#e8f5e9";
const WHITE = "#ffffff";
const BORDER = "#cbd5cb";

const thStyle = `
  border: 1px solid ${BORDER};
  padding: 8px;
  font-size: 18px;
  text-align: center;
  color: #fff;
  font-weight: 900;
  background-color: ${GREEN} !important;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  border-radius: 0 !important;
  order: none !important;
  border-bottom: 2px solid ${BORDER};
`;

const tdBaseStyle = `
  border: 1px solid ${BORDER};
  padding: 8px;
  font-size: 14px;
  text-align: center;
  color: #000;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
`;

const escapeHtml = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const toPersian = (num: string | number) =>
  String(num).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d)]);

const getFactorPaymentLine = () => {
  const rawNumber = process.env.EXPO_PUBLIC_FACTOR_PAYMENT_CARD_NUMBER?.trim();
  const rawOwner = process.env.EXPO_PUBLIC_FACTOR_PAYMENT_CARD_OWNER?.trim();

  if (!rawNumber || !rawOwner) return "";

  const owner = escapeHtml(toPersian(rawOwner));
  const parts = rawNumber
    .split(/[-–—]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const numberDisplay =
    parts.length > 0 ? parts.map(toPersian).join(" - ") : toPersian(rawNumber);

  return `${numberDisplay} (${owner})`;
};

const createTableHtml = (
  items: Item[],
  name: string,
  date: string,
  total_price: number,
  persian_price: string,
  brandImageUri?: string
) => `
<!DOCTYPE html>
<html dir="rtl" lang="fa">
  <head>
    <meta charset="UTF-8" />
    <style>
      @font-face {
        font-family: 'B Nazanin';
        src: url('https://cdn.jsdelivr.net/gh/nicefont/BNazanin@main/BNazanin.ttf') format('truetype');
        font-weight: normal;
        font-style: normal;
      }

      @font-face {
        font-family: 'B Nazanin';
        src: url('https://cdn.jsdelivr.net/gh/nicefont/BNazanin@main/BNazaninBold.ttf') format('truetype');
        font-weight: bold;
        font-style: normal;
      }

      .nastaliq-title {
        font-family: 'IranNastaliq', 'B Nazanin', Tahoma, Arial, sans-serif !important;
        font-weight: normal !important;
      }

      * {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        font-family: 'B Nazanin', Tahoma, Arial, sans-serif;
      }

      body {
        font-family: 'B Nazanin', Tahoma, Arial, sans-serif;
        padding: 40px 40px;
        color: #000;
        margin: 20px 0;
      }

      table {
        width: 100%;
        border-collapse: collapse;
      }
    </style>
  </head>

  <body style="-webkit-print-color-adjust: exact; print-color-adjust: exact;">
    <!-- Header -->
    <div style="text-align: center;">
      <h2
        style="
          margin-top: 30px;
          margin-bottom: 0;
          font-size: 30px;
          font-weight: 900;
        "
        class="nastaliq-title"
      >
        به نام دوست
      </h2>

      <table
        style="
          margin: 25px auto 0 auto;
          width: 80%;
          height: 100px;
          border-collapse: collapse;
          table-layout: fixed;
        "
      >
        <tr>
          <td
            style="
              width: 50%;
              padding: 8px 16px;
              font-size: 24px;
              background-color: ${GREEN} !important;
              color: #fff;
              text-align: center;
            "
          >
            نام: ${escapeHtml(name)}
          </td>

          <td
            style="
              width: 50%;
              padding: 8px 16px;
              font-size: 24px;
              background-color: ${GREEN} !important;
              color: #fff;
              text-align: center;
            "
          >
            تاریخ: ${toPersian(date)}
          </td>
        </tr>
      </table>
    </div>

    <p style="text-align: right; margin: 20px 0 0 0; font-size: 12px; color: #000;">
      تمامی اقلام به تومان میباشد
    </p>

    <!-- Items Table -->
    <table style="margin-top: 8px;">
      <thead>
        <tr>
          <th style="${thStyle}">#</th>
          <th style="${thStyle}">اقلام مصرفی / خدمات</th>
          <th style="${thStyle}">تعداد / زمان</th>
          <th style="${thStyle}">قیمت واحد</th>
          <th style="${thStyle}">جمع کل</th>
          <th style="${thStyle}">توضیحات</th>
        </tr>
      </thead>

      <tbody>
        ${items
          .map((item, index) => {
            const rowBg = index % 2 === 0 ? LIGHT_GREEN : WHITE;

            const tdStyle = `
              ${tdBaseStyle}
              background-color: ${rowBg} !important;
            `;

            let count = 0;
            let unit = 0;
            if (item.count) {
              count = Number(item.count) || 0;
            } else {
              count = Number(item.time) || 0;
            }
            if (item.base_price) {
              unit = Number(item.base_price.replace(/_/g, "")) || 0;
            } else {
              unit = Number(item.time_scale_price.replace(/_/g, "")) || 0;
            }
            const lineTotal = count * unit;

            return `
              <tr>
                <td style="${tdStyle}">${toPersian(index + 1)}</td>
                <td style="${tdStyle}">${escapeHtml(item.name)}</td>
                <td style="${tdStyle}">${toPersian(count)}</td>
                <td style="${tdStyle}">${toPersian(unit.toLocaleString())}</td>
                <td style="${tdStyle}">${toPersian(
              lineTotal.toLocaleString()
            )}</td>
                <td style="${tdStyle} text-align: right;">${escapeHtml(
              item.explain ?? ""
            )}</td>
              </tr>
            `;
          })
          .join("")}
      </tbody>
    </table>

    <!-- Footer -->
    <div
      style="
        margin-top: 20px;
        width: 100%;
      "
    >
      <div
        style="
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
          width: 100%;
        "
      >
        <div style="display: flex; gap: 45px; font-size: 22px; font-weight: bold; margin-bottom: 12px;">
          <span>جمع کل: ${toPersian(
            Number(total_price || 0).toLocaleString()
          )}</span>
          <span>${toPersian(persian_price)}</span>
        </div>

        <div
          style="
            display: flex;
            justify-content: space-between;
            align-items: center;
            width: 100%;
          "
        >
          <div style="font-size: 22px; color: #333; font-weight: bold">
            ${getFactorPaymentLine()}
          </div>
          <div style="font-size: 22px; color: #333;">
            امضا
          </div>
        </div>
      </div>
    </div>

    ${
      brandImageUri
        ? `
    <!-- Brand -->
    <div style="margin-top: 70px; text-align: center; width: 100%;">
      <img
        src="${escapeHtml(brandImageUri)}"
        alt="brand"
        style="width: 100%; height: auto; display: inline-block;"
      />
    </div>
    `
        : ""
    }
    
  </body>
</html>

`;

async function getPngAssetAsDataUri(
  moduleId: number
): Promise<string | undefined> {
  try {
    const asset = Asset.fromModule(moduleId);
    await asset.downloadAsync();

    const uri = asset.localUri ?? asset.uri;
    if (!uri) return undefined;

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return `data:image/png;base64,${base64}`;
  } catch (e) {
    console.warn("Failed to load brand image for PDF:", e);
    return undefined;
  }
}

export async function exportFactorPdf(factor: Factor, db: SQLiteDatabase) {
  const items = await db.getAllAsync<Item>(
    `SELECT * FROM factor_items WHERE factor_id = ?`,
    [factor.id]
  );

  // Use an embedded base64 data URI so `expo-print` can reliably render it on device (Android WebView).
  const brandImageUri = await getPngAssetAsDataUri(
    require("../assets/images/brand.png")
  );

  const html = createTableHtml(
    items as Item[],
    factor.name,
    factor.date,
    factor.total_price,
    factor.persian_price,
    brandImageUri
  );

  const { uri } = await Print.printToFileAsync({ html });

  const safeName = `${factor.name}-${factor.date}.pdf`
    .replace(/\s+/g, "_")
    .replace(/[\/\\:*?"<>|]/g, "_");

  const newUri = (FileSystem.documentDirectory ?? "") + safeName;

  await FileSystem.copyAsync({
    from: uri,
    to: newUri,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(newUri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
    });
  } else {
    console.warn("Sharing is not available on this device.");
  }
}
