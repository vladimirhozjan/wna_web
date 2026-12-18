// Vendor menus and plan limits change often: re-check that vendor's official help pages before editing its card, then bump its lastChecked.
// Claude: https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
// ChatGPT: https://help.openai.com/en/articles/11487775-apps-in-chatgpt (Connected apps in ChatGPT, read 2026-12-18)
// ChatGPT: https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt (read 2026-12-18)
export const connectAi = {
    glama: {
        listingUrl: 'https://glama.ai/mcp/connectors/com.whatsnextaction/wna',
        badgeSrc: '/badges/glama-score.svg',
    },
    vendors: [
        {
            id: 'claude',
            name: 'Claude',
            lastChecked: '2026-11-02',
            addressStep: true,
            plan: 'Works on every Claude plan. On Free you can add one custom connector. On Team and Enterprise, an owner adds the connector first; members then connect it.',
            steps: [
                'Copy the address above.',
                'In Claude, open Customize → Connectors, choose + Add and then Add custom connector.',
                'Enter WhatsNextAction as the name, paste the address and choose Continue. Keep the suggested sign-in settings and choose Add.',
                'Choose Connect. WhatsNextAction opens: sign in if needed, check that Claude is the app asking, and tap Allow access.',
                'In a new chat, choose + → Connectors, turn WhatsNextAction on and ask, for example, "What\'s on my Today list?"',
            ],
        },
        {
            id: 'chatgpt',
            name: 'ChatGPT',
            lastChecked: '2026-12-18',
            plan: 'WhatsNextAction is in the ChatGPT app directory. Whether you can use it depends on your ChatGPT plan, region, workspace and role. If ChatGPT shows Disabled by admin, ask your workspace admin to review the app.',
            steps: [
                {
                    before: 'Open ',
                    link: {
                        text: 'WhatsNextAction in the ChatGPT app directory',
                        url: 'https://chatgpt.com/plugins/plugin_asdk_app_6b02bac6eb0c81918bc0fdb4bf5c19aa',
                    },
                    after: ', or in ChatGPT open Settings → Plugins and select WhatsNextAction.',
                },
                'Choose Install plugin if shown, then Connect.',
                'WhatsNextAction opens: sign in if needed, check that ChatGPT is the app asking, and tap Allow access.',
                'In a new chat, type @, pick WhatsNextAction and ask, for example, "Add \'Call the dentist\' to my Inbox."',
            ],
        },
    ],
}
