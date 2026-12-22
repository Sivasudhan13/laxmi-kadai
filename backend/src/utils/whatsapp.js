export function formatOrderWhatsAppMessage(order) {
  const lines = [
    `*NEW ORDER — LAXMI Silks & Readymades*`,
    `Order No: *${order.orderNumber}*`,
    `Status: ${order.orderStatus}`,
    `Payment: ${String(order.paymentMethod || '').toUpperCase()} (${order.paymentStatus})`,
    ``,
    `*Customer:* ${order.customerInfo?.name || ''}`,
    `Phone: ${order.customerInfo?.phone || ''}`,
    `Email: ${order.customerInfo?.email || ''}`,
    ``,
    `*Delivery Address:*`,
    `${order.shippingAddress?.fullName || ''}`,
    `${order.shippingAddress?.line1 || ''}${order.shippingAddress?.line2 ? ', ' + order.shippingAddress.line2 : ''}`,
    `${order.shippingAddress?.city || ''}, ${order.shippingAddress?.state || ''} - ${order.shippingAddress?.pincode || ''}`,
    ``,
    `*Items:*`,
    ...(order.items || []).map((item, idx) => {
      const variant = [item.selectedColor, item.selectedSize].filter(Boolean).join(' / ');
      return `${idx + 1}. ${item.name}${variant ? ` (${variant})` : ''} × ${item.quantity} — ₹${Number(item.price * item.quantity).toLocaleString('en-IN')}`;
    }),
    ``,
    `Subtotal: ₹${Number(order.subtotal || 0).toLocaleString('en-IN')}`,
    `Shipping: ${order.shippingCharge === 0 ? 'Complimentary' : `₹${Number(order.shippingCharge).toLocaleString('en-IN')}`}`,
    `*Total Amount: ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}*`,
  ];
  return lines.join('\n');
}

export function buildOrderWhatsAppUrl(order, ownerWhatsappNumber) {
  const cleaned = String(ownerWhatsappNumber || '919876543210').replace(/[^0-9]/g, '');
  const message = formatOrderWhatsAppMessage(order);
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function buildInvoiceWhatsAppUrl(invoice, storeName = 'LAXMI Silks & Readymades') {
  const digits = String(invoice.customerPhone || '').replace(/[^0-9]/g, '');
  const targetPhone = digits.length === 10 ? `91${digits}` : digits;

  const isWholesale = invoice.billType === 'wholesale';

  const lines = [
    `*${storeName}*${isWholesale ? ' — WHOLESALE INVOICE' : ''}`,
    `Thank you for your business, *${invoice.partyBusinessName || invoice.customerName}*!`,
    ...(invoice.partyGstin ? [`GSTIN: ${invoice.partyGstin}`] : []),
    ``,
    `Bill No: *${invoice.invoiceNumber}*`,
    `Date: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString('en-IN')}`,
    `Payment: ${invoice.paymentMethod} (${invoice.paymentStatus})`,
    ``,
    `*Items Purchased:*`,
    ...(invoice.items || []).map((item, idx) => {
      const extras = [item.color, item.size, item.hsnCode ? `HSN:${item.hsnCode}` : '', item.details]
        .filter(Boolean)
        .join(' • ');
      return `${idx + 1}. ${item.name}${extras ? ` [${extras}]` : ''} × ${item.quantity} — ₹${Number(item.lineTotal).toLocaleString('en-IN')}`;
    }),
    ``,
    `Subtotal: ₹${Number(invoice.subtotal || 0).toLocaleString('en-IN')}`,
    ...(invoice.discountAmount > 0
      ? [`Discount: -₹${Number(invoice.discountAmount).toLocaleString('en-IN')}`]
      : []),
    ...(invoice.gstAmount > 0
      ? [`GST (${invoice.gstPercent}%): ₹${Number(invoice.gstAmount).toLocaleString('en-IN')}`]
      : []),
    `*Grand Total: ₹${Number(invoice.totalAmount || 0).toLocaleString('en-IN')}*`,
    ...(invoice.balanceDue > 0
      ? [`Balance Due: ₹${Number(invoice.balanceDue).toLocaleString('en-IN')}`]
      : []),
    ``,
    `We look forward to welcoming you again!`,
  ];

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export async function notifyOwnerWhatsApp(order, ownerWhatsappNumber) {
  const url = buildOrderWhatsAppUrl(order, ownerWhatsappNumber);
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const cleanedOwner = String(ownerWhatsappNumber || '').replace(/[^0-9]/g, '');

  if (!token || !phoneNumberId || !cleanedOwner) {
    return { sent: false, mode: 'link', url };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: cleanedOwner,
        type: 'text',
        text: { body: formatOrderWhatsAppMessage(order) },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.warn('WhatsApp Cloud API warning:', errText);
      return { sent: false, mode: 'link', url };
    }
    return { sent: true, mode: 'cloud-api', url };
  } catch (err) {
    console.warn('WhatsApp Cloud API error:', err.message);
    return { sent: false, mode: 'link', url };
  }
}
