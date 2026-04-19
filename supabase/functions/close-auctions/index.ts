import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const resendApiKey = Deno.env.get('RESEND_API_KEY');
const fromEmail = Deno.env.get('HOST_NOTIFICATION_FROM') ?? 'Northstar Lots <notifications@example.com>';
const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';

const supabase = createClient(supabaseUrl, serviceRoleKey);

const sendEmail = async (email: string, subject: string, html: string) => {
  if (!resendApiKey) {
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [email],
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const payload = await response.text();
    throw new Error(payload);
  }
};

Deno.serve(async () => {
  const { data, error } = await supabase.rpc('close_expired_auctions');

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  const notifications = data ?? [];

  for (const notification of notifications) {
    const payload = notification.payload as {
      auctionId: string;
      title: string;
      winnerAlias: string;
      winnerName: string;
      winnerEmail: string;
      winnerPhone: string;
      finalAmount: number;
    };

    const dashboardLink = `${appUrl}/dashboard/auctions/${payload.auctionId}`;

    await sendEmail(
      notification.email,
      `Auction closed: ${payload.title}`,
      `
        <h1>${payload.title} has closed</h1>
        <p><strong>Winning alias:</strong> ${payload.winnerAlias}</p>
        <p><strong>Winner:</strong> ${payload.winnerName}</p>
        <p><strong>Email:</strong> ${payload.winnerEmail}</p>
        <p><strong>Phone:</strong> ${payload.winnerPhone}</p>
        <p><strong>Final amount:</strong> $${Number(payload.finalAmount).toLocaleString()}</p>
        <p><a href="${dashboardLink}">Open the host desk result view</a></p>
      `
    );

    await supabase
      .from('host_notifications')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .eq('id', notification.id);

    await supabase
      .from('auction_results')
      .update({
        notification_sent_at: new Date().toISOString(),
      })
      .eq('id', notification.auction_result_id);
  }

  return new Response(JSON.stringify({ processed: notifications.length }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
