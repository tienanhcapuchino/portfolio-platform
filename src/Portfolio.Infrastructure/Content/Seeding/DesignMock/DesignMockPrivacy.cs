using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding.DesignMock;

/// <summary>The privacy policy of the design mock (U15, v7): the words of the prototype, written as the markdown of the admin.</summary>
internal static class DesignMockPrivacy
{
    public static LocalizedText Title { get; } = new("Chính sách quyền riêng tư", "Privacy policy");

    public static LocalizedText Body { get; } = new(
        """
        Trang này nói rõ trang web thu thập dữ liệu gì về bạn và dùng vào việc gì.

        ## Dữ liệu tôi thu thập

        **Khi bạn gửi tin nhắn qua form liên hệ**, tôi lưu tên, email, nội dung tin nhắn và thời điểm nhận. Tôi chỉ dùng chúng để đọc và trả lời bạn, không bán và không chia sẻ cho ai.

        **Khi bạn xem trang**, tôi không đặt cookie theo dõi và không dùng công cụ phân tích của bên thứ ba. Nếu bạn chọn giao diện tối, lựa chọn đó chỉ lưu trong trình duyệt của bạn.

        ## Cloudflare

        Trang chạy sau Cloudflare. Form liên hệ dùng Cloudflare Turnstile để phân biệt người với bot.

        ## Lưu bao lâu

        Tin nhắn liên hệ tự xóa 6 tháng sau khi nhận.

        ## Quyền của bạn

        Bạn có thể nhờ tôi xóa tin nhắn sớm hơn bằng cách gửi một tin qua form liên hệ, ghi rõ email bạn đã dùng.
        """,
        """
        This page explains what data this site collects about you and how it is used.

        ## Data I collect

        **When you send a message through the contact form**, I store your name, email address, the text of your message and the time I received it. I use them only to read and answer you. I do not sell or share them.

        **When you browse the site**, I set no tracking cookies and use no third-party analytics. If you choose the night theme, that choice is kept only in your own browser.

        ## Cloudflare

        The site runs behind Cloudflare. The contact form uses Cloudflare Turnstile to tell people from bots.

        ## How long I keep it

        Contact messages are deleted automatically 6 months after they are received.

        ## Your rights

        You can ask me to delete your message earlier by sending a message through the contact form, saying which email address you used.
        """);
}
