require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const { QuickDB } = require("quick.db");

const db = new QuickDB();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// =========================
// DANH SÁCH CÁ
// =========================

const fishes = [

    {
        name: "🐟 Cá Chép",
        rarity: "Common",
        price: 50,
        chance: 40
    },

    {
        name: "🐠 Cá Hồi",
        rarity: "Rare",
        price: 200,
        chance: 25
    },

    {
        name: "🦈 Cá Mập",
        rarity: "Epic",
        price: 1000,
        chance: 10
    },

    {
        name: "🐉 Rồng Biển",
        rarity: "Legendary",
        price: 5000,
        chance: 2
    }

];

// =========================
// RANDOM CÁ
// =========================

function randomFish(boost = 1) {

    const pool = [];

    for (const fish of fishes) {

        let chance = fish.chance;

        if (fish.rarity !== "Common") {
            chance *= boost;
        }

        for (let i = 0; i < chance; i++) {
            pool.push(fish);
        }
    }

    return pool[Math.floor(Math.random() * pool.length)];
}

// =========================
// READY
// =========================

client.once("clientReady", () => {
    console.log(`✅ ${client.user.tag} online`);
});

// =========================
// MESSAGE COMMANDS
// =========================

client.on("messageCreate", async (message) => {

    if (message.author.bot) return;

    const userId = message.author.id;

    const args = message.content.split(" ");
    const cmd = args.shift().toLowerCase();

    // =========================
    // PANEL
    // =========================

    if (cmd === "!fish") {

        const row = new ActionRowBuilder()
        .addComponents(

            new ButtonBuilder()
            .setCustomId("fish_btn")
            .setLabel("🎣 Câu Cá")
            .setStyle(ButtonStyle.Primary),

            new ButtonBuilder()
            .setCustomId("profile_btn")
            .setLabel("👤 Profile")
            .setStyle(ButtonStyle.Secondary),

            new ButtonBuilder()
            .setCustomId("shop_btn")
            .setLabel("🛒 Shop")
            .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
            .setCustomId("gacha_btn")
            .setLabel("🎁 Gacha")
            .setStyle(ButtonStyle.Danger)

        );

        const embed = new EmbedBuilder()
        .setTitle("🎣 Fishing Minigame")
        .setDescription(
`Bấm nút bên dưới để chơi

💰 Economy
🏆 Leaderboard
🎁 Gacha
✨ Booster`
        )
        .setColor("Blue");

        return message.reply({
            embeds: [embed],
            components: [row]
        });
    }

    // =========================
    // LEADERBOARD
    // =========================

    if (cmd === "!topfish") {

        const all = await db.all();

        const users = all
        .filter(d => d.id.startsWith("fish_"))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);

        let text = "";

        for (let i = 0; i < users.length; i++) {

            const id = users[i].id.replace("fish_", "");

            text += `${i + 1}. <@${id}> - ${users[i].value} cá\n`;
        }

        const embed = new EmbedBuilder()
        .setTitle("🏆 Fishing Leaderboard")
        .setDescription(text || "Không có dữ liệu")
        .setColor("Gold");

        return message.reply({
            embeds: [embed]
        });
    }

    // =========================
    // QUEST
    // =========================

    if (cmd === "!quest") {

        const progress =
            await db.get(`quest_${userId}`) || 0;

        const required = 10;

        if (progress >= required) {

            await db.add(`money_${userId}`, 3000);

            await db.set(`quest_${userId}`, 0);

            return message.reply(
                "🎁 Bạn đã nhận 3000 ZCoin"
            );
        }

        return message.reply(
            `📜 Nhiệm vụ:\n🎣 Câu ${required} cá\nTiến độ: ${progress}/${required}`
        );
    }

});

// =========================
// BUTTONS
// =========================

client.on("interactionCreate", async (interaction) => {

    if (!interaction.isButton()) return;

    const userId = interaction.user.id;

    // =========================
    // FISH BUTTON
    // =========================

    if (interaction.customId === "fish_btn") {

        const boost =
            await db.get(`boost_${userId}`) || 1;

        const fish = randomFish(boost);

        await db.add(`fish_${userId}`, 1);
        await db.add(`money_${userId}`, fish.price);
        await db.add(`xp_${userId}`, 20);
        await db.add(`quest_${userId}`, 1);

        let xp =
            await db.get(`xp_${userId}`) || 0;

        let level =
            await db.get(`level_${userId}`) || 1;

        // LEVEL UP
        if (xp >= level * 100) {

            level++;

            await db.set(`level_${userId}`, level);
            await db.set(`xp_${userId}`, 0);

            await db.add(`money_${userId}`, 1000);
        }

        // INVENTORY
        const inv =
            await db.get(`inv_${userId}`) || [];

        const existing = inv.find(
            f => f.name === fish.name
        );

        if (existing) {

            existing.amount += 1;

        } else {

            inv.push({
                name: fish.name,
                rarity: fish.rarity,
                amount: 1
            });
        }

        await db.set(`inv_${userId}`, inv);

        const embed = new EmbedBuilder()
        .setTitle("🎣 Bạn đã câu được cá!")
        .setDescription(
`🐟 Cá: ${fish.name}
⭐ Độ hiếm: ${fish.rarity}
💰 +${fish.price} ZCoin`
        )
        .setColor("Green");

        return interaction.reply({
            embeds: [embed]
        });
    }

    // =========================
    // PROFILE
    // =========================

    if (interaction.customId === "profile_btn") {

        const money =
            await db.get(`money_${userId}`) || 0;

        const fish =
            await db.get(`fish_${userId}`) || 0;

        const level =
            await db.get(`level_${userId}`) || 1;

        const xp =
            await db.get(`xp_${userId}`) || 0;

        const boost =
            await db.get(`boost_${userId}`) || 1;

        const embed = new EmbedBuilder()
        .setTitle(`👤 ${interaction.user.username}`)
        .setDescription(
`💰 ZCoin: ${money}

🎣 Cá đã câu: ${fish}

⭐ Level: ${level}

✨ XP: ${xp}/${level * 100}

🚀 Booster: x${boost}`
        )
        .setColor("Blue");

        return interaction.reply({
            embeds: [embed],
            ephemeral: true
        });
    }

    // =========================
    // SHOP
    // =========================

    if (interaction.customId === "shop_btn") {

        const row = new ActionRowBuilder()
        .addComponents(

            new ButtonBuilder()
            .setCustomId("buy_boost")
            .setLabel("✨ Mua Booster")
            .setStyle(ButtonStyle.Success)

        );

        const embed = new EmbedBuilder()
        .setTitle("🛒 Fishing Shop")
        .setDescription(
`✨ Luck Booster = 5000 ZCoin

Tăng tỉ lệ cá hiếm`
        )
        .setColor("Yellow");

        return interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    }

    // =========================
    // BUY BOOSTER
    // =========================

    if (interaction.customId === "buy_boost") {

        const money =
            await db.get(`money_${userId}`) || 0;

        if (money < 5000) {

            return interaction.reply({
                content: "❌ Không đủ tiền.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 5000);

        const boost =
            await db.get(`boost_${userId}`) || 1;

        await db.set(
            `boost_${userId}`,
            boost + 0.5
        );

        return interaction.reply({
            content: "✨ Đã mua Luck Booster",
            ephemeral: true
        });
    }

    // =========================
    // GACHA
    // =========================

    if (interaction.customId === "gacha_btn") {

        const money =
            await db.get(`money_${userId}`) || 0;

        if (money < 2000) {

            return interaction.reply({
                content: "❌ Cần 2000 ZCoin để quay.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 2000);

        const rewards = [

            "💰 1000 ZCoin",
            "💰 5000 ZCoin",
            "✨ Booster x0.5",
            "🦈 Cá Mập",
            "🐉 Rồng Biển"

        ];

        const reward =
            rewards[Math.floor(Math.random() * rewards.length)];

        if (reward === "💰 1000 ZCoin") {
            await db.add(`money_${userId}`, 1000);
        }

        if (reward === "💰 5000 ZCoin") {
            await db.add(`money_${userId}`, 5000);
        }

        if (reward === "✨ Booster x0.5") {

            const boost =
                await db.get(`boost_${userId}`) || 1;

            await db.set(
                `boost_${userId}`,
                boost + 0.5
            );
        }

        const embed = new EmbedBuilder()
        .setTitle("🎁 Gacha Box")
        .setDescription(
            `Bạn nhận được:\n${reward}`
        )
        .setColor("Purple");

        return interaction.reply({
            embeds: [embed]
        });
    }

});

// =========================
// ERROR
// =========================

process.on("unhandledRejection", console.error);
process.on("uncaughtException", console.error);

// =========================
// LOGIN
// =========================

client.login(process.env.TOKEN);