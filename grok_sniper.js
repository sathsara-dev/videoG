const { chromium } = require('playwright');
const axios = require('axios');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();

    // Cookies Inject කිරීම
    const cookieJson = JSON.parse(process.env.GROK_COOKIES);
    await context.addCookies(cookieJson);

    const page = await context.newPage();
    const prompt = process.env.PROMPT;
    const webhook = process.env.WEBHOOK_URL;

    try {
        await page.goto('https://grok.com/?referrer=imagine', { waitUntil: 'networkidle' });
        
        // Prompt එක ඇතුළත් කිරීම (Grok ගේ textarea එකට)
        await page.fill('textarea', prompt);
        await page.press('textarea', 'Enter');

        console.log("Generating...");
        
        // Image එකක් හෝ වීඩියෝවක් එනකම් රැඳී සිටීම
        // Grok ගේ අලුත්ම UI එකට අනුව Selector එක මාරු වෙන්න පුළුවන්
        await page.waitForSelector('img[alt="Generated Image"]', { timeout: 90000 });
        
        const mediaUrl = await page.evaluate(() => {
            return document.querySelector('img[alt="Generated Image"]').src;
        });

        // n8n එකට ප්‍රතිඵලය යැවීම
        await axios.post(webhook, {
            status: "success",
            prompt: prompt,
            result_url: mediaUrl
        });

        console.log("Done! Sent to n8n.");

    } catch (error) {
        await axios.post(webhook, { status: "error", message: error.message });
    } finally {
        await browser.close();
    }
})();
