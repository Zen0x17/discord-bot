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
// CÁ
// =========================

const fishes = [

    {
        name: "🐟 Cá Chép",
        rarity: "Common",
        price: 50,
        chance: 45
    },

    {
        name: "🐠 Cá Hồi",
        rarity: "Rare",
        price: 250,
        chance: 25
    },

    {
        name: "🦑 Mực Khổng Lồ",
        rarity: "Epic",
        price: 1000,
        chance: 10
    },

    {
        name: "🦈 Cá Mập",
        rarity: "Legendary",
        price: 4000,
        chance: 3
    },

    {
        name: "🐉 Rồng Biển",
        rarity: "Mythic",
        price: 10000,
        chance: 1
    }

];

// =========================
// CẦN CÂU
// =========================

const rods = {

    basic: {
        name: "🎣 Basic Rod",
        price: 0,
        multiplier: 1
    },

    iron: {
        name: "⚙️ Iron Rod",
        price: 5000,
        multiplier: 1.3
    },

    golden: {
        name: "✨ Golden Rod",
        price: 20000,
        multiplier: 1.8
    },

    dragon: {
        name: "🐉 Dragon Rod",
        price: 50000,
        multiplier: 2.5
    }

};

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
    // MENU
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
        .setTitle("🎣 Fishing System")
        .setDescription(
`✨ Hệ thống câu cá đầy đủ

🎣 Câu cá
💰 Economy
🏆 Leaderboard
🎁 Gacha
🚀 Booster
⭐ Level System`
        )
        .setColor("Blue");

        return message.reply({
            embeds: [embed],
            components: [row]
        });
    }

    // =========================
    // PROFILE
    // =========================

    if (cmd === "!profile") {

        const money = await db.get(`money_${userId}`) || 0;
        const fish = await db.get(`fish_${userId}`) || 0;
        const level = await db.get(`level_${userId}`) || 1;
        const xp = await db.get(`xp_${userId}`) || 0;
        const rod = await db.get(`rod_${userId}`) || "basic";
        const total = await db.get(`earned_${userId}`) || 0;

        const embed = new EmbedBuilder()
        .setTitle(`👤 ${message.author.username}`)
        .setDescription(
`💰 Tiền: ${money} ZCoin
🎣 Cá đã câu: ${fish}
⭐ Level: ${level}
✨ XP: ${xp}/${level * 100}
🎣 Cần câu: ${rods[rod].name}
💸 Tổng tiền kiếm được: ${total}`
        )
        .setColor("Blue");

        return message.reply({ embeds: [embed] });
    }

    // =========================
    // INVENTORY
    // =========================

    if (cmd === "!inventory") {

        const inv = await db.get(`inv_${userId}`) || [];

        if (!inv.length) {
            return message.reply("❌ Kho đồ trống.");
        }

        let text = "";

        for (const item of inv) {
            text += `${item.name} x${item.amount} (${item.rarity})\n`;
        }

        const embed = new EmbedBuilder()
        .setTitle("🎒 Kho Cá")
        .setDescription(text)
        .setColor("Green");

        return message.reply({ embeds: [embed] });
    }

    // =========================
    // SELL ALL
    // =========================

    if (cmd === "!sellall") {

        const inv = await db.get(`inv_${userId}`) || [];

        if (!inv.length) {
            return message.reply("❌ Bạn không có cá.");
        }

        let total = 0;

        for (const item of inv) {

            const fishData = fishes.find(f => f.name === item.name);

            total += fishData.price * item.amount;
        }

        await db.add(`money_${userId}`, total);
        await db.add(`earned_${userId}`, total);

        await db.set(`inv_${userId}`, []);

        return message.reply(
            `💰 Đã bán toàn bộ cá và nhận ${total} ZCoin`
        );
    }

    // =========================
    // TOP MONEY
    // =========================

    if (cmd === "!topmoney") {

        const all = await db.all();

        const users = all
        .filter(x => x.id.startsWith("money_"))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);

        let text = "";

        for (let i = 0; i < users.length; i++) {

            const id = users[i].id.replace("money_", "");

            text += `${i + 1}. <@${id}> - ${users[i].value} ZCoin\n`;
        }

        const embed = new EmbedBuilder()
        .setTitle("💰 Top Money")
        .setDescription(text || "Không có dữ liệu")
        .setColor("Gold");

        return message.reply({ embeds: [embed] });
    }

    // =========================
    // TOP FISH
    // =========================

    if (cmd === "!topfish") {

        const all = await db.all();

        const users = all
        .filter(x => x.id.startsWith("fish_"))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);

        let text = "";

        for (let i = 0; i < users.length; i++) {

            const id = users[i].id.replace("fish_", "");

            text += `${i + 1}. <@${id}> - ${users[i].value} cá\n`;
        }

        const embed = new EmbedBuilder()
        .setTitle("🏆 Top Fishing")
        .setDescription(text || "Không có dữ liệu")
        .setColor("Purple");

        return message.reply({ embeds: [embed] });
    }

    // =========================
    // DAILY QUEST
    // =========================

    if (cmd === "!daily") {

        const progress = await db.get(`daily_${userId}`) || 0;

        if (progress >= 20) {

            await db.add(`money_${userId}`, 5000);
            await db.set(`daily_${userId}`, 0);

            return message.reply(
                "🎁 Bạn đã nhận 5000 ZCoin từ nhiệm vụ hằng ngày"
            );
        }

        return message.reply(
            `📜 Nhiệm vụ ngày:\n🎣 Câu 20 cá\nTiến độ: ${progress}/20`
        );
    }

    // =========================
    // RARITY LIST
    // =========================

    if (cmd === "!rarity") {

        const embed = new EmbedBuilder()
        .setTitle("⭐ Độ Hiếm Cá")
        .setDescription(
`Common
Rare
Epic
Legendary
Mythic`
        )
        .setColor("Orange");

        return message.reply({ embeds: [embed] });
    }

    // =========================
    // FISH LIST
    // =========================

    if (cmd === "!fishlist") {

        let text = "";

        for (const fish of fishes) {

            text += `${fish.name} - ${fish.rarity} - ${fish.price} ZCoin\n`;
        }

        const embed = new EmbedBuilder()
        .setTitle("🐟 Danh Sách Cá")
        .setDescription(text)
        .setColor("Aqua");

        return message.reply({ embeds: [embed] });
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

        const boost = await db.get(`boost_${userId}`) || 1;

        const rod = await db.get(`rod_${userId}`) || "basic";

        const rodBoost = rods[rod].multiplier;

        const fish = randomFish(boost * rodBoost);

        let amount = 1;

        if (boost >= 2) {
            amount += 1;
        }

        await db.add(`fish_${userId}`, amount);
        await db.add(`xp_${userId}`, 20);
        await db.add(`daily_${userId}`, amount);

        let xp = await db.get(`xp_${userId}`) || 0;
        let level = await db.get(`level_${userId}`) || 1;

        // LEVEL UP
        if (xp >= level * 100) {

            level++;

            await db.set(`level_${userId}`, level);
            await db.set(`xp_${userId}`, 0);

            const reward = level * 1000;

            await db.add(`money_${userId}`, reward);

            interaction.channel.send(
                `🎉 ${interaction.user} đã lên level ${level} và nhận ${reward} ZCoin`
            );
        }

        // INVENTORY

        const inv = await db.get(`inv_${userId}`) || [];

        const existing = inv.find(
            x => x.name === fish.name
        );

        if (existing) {
            existing.amount += amount;
        } else {
            inv.push({
                name: fish.name,
                rarity: fish.rarity,
                amount: amount
            });
        }

        await db.set(`inv_${userId}`, inv);

        const embed = new EmbedBuilder()
        .setTitle("🎣 Bạn đã câu được cá")
        .setDescription(
`🐟 ${fish.name}
⭐ ${fish.rarity}
📦 Số lượng: x${amount}
💰 Giá bán: ${fish.price} ZCoin`
        )
        .setColor("Green");

        return interaction.reply({ embeds: [embed] });
    }

    // =========================
    // PROFILE BUTTON
    // =========================

    if (interaction.customId === "profile_btn") {

        const money = await db.get(`money_${userId}`) || 0;
        const fish = await db.get(`fish_${userId}`) || 0;
        const level = await db.get(`level_${userId}`) || 1;
        const xp = await db.get(`xp_${userId}`) || 0;

        const embed = new EmbedBuilder()
        .setTitle(`👤 ${interaction.user.username}`)
        .setDescription(
`💰 Tiền: ${money}
🎣 Cá đã câu: ${fish}
⭐ Level: ${level}
✨ XP: ${xp}/${level * 100}`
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

        const embed = new EmbedBuilder()
        .setTitle("🛒 Fishing Shop")
        .setDescription(
`⚙️ Iron Rod = 5000
✨ Golden Rod = 20000
🐉 Dragon Rod = 50000

🚀 Booster = 3000`
        )
        .setColor("Yellow");

        const row = new ActionRowBuilder()
        .addComponents(

            new ButtonBuilder()
            .setCustomId("buy_iron")
            .setLabel("Iron Rod")
            .setStyle(ButtonStyle.Secondary),

            new ButtonBuilder()
            .setCustomId("buy_gold")
            .setLabel("Golden Rod")
            .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
            .setCustomId("buy_boost")
            .setLabel("Booster")
            .setStyle(ButtonStyle.Primary)

        );

        return interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    }

    // =========================
    // BUY IRON
    // =========================

    if (interaction.customId === "buy_iron") {

        const money = await db.get(`money_${userId}`) || 0;

        if (money < 5000) {
            return interaction.reply({
                content: "❌ Không đủ tiền.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 5000);
        await db.set(`rod_${userId}`, "iron");

        return interaction.reply({
            content: "⚙️ Đã mua Iron Rod",
            ephemeral: true
        });
    }

    // =========================
    // BUY GOLD
    // =========================

    if (interaction.customId === "buy_gold") {

        const money = await db.get(`money_${userId}`) || 0;

        if (money < 20000) {
            return interaction.reply({
                content: "❌ Không đủ tiền.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 20000);
        await db.set(`rod_${userId}`, "golden");

        return interaction.reply({
            content: "✨ Đã mua Golden Rod",
            ephemeral: true
        });
    }

    // =========================
    // BUY BOOSTER
    // =========================

    if (interaction.customId === "buy_boost") {

        const money = await db.get(`money_${userId}`) || 0;

        if (money < 3000) {
            return interaction.reply({
                content: "❌ Không đủ tiền.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 3000);

        const boost = await db.get(`boost_${userId}`) || 1;

        await db.set(`boost_${userId}`, boost + 0.5);

        return interaction.reply({
            content: "🚀 Đã mua Booster",
            ephemeral: true
        });
    }

    // =========================
    // GACHA
    // =========================

    if (interaction.customId === "gacha_btn") {

        const money = await db.get(`money_${userId}`) || 0;

        if (money < 5000) {
            return interaction.reply({
                content: "❌ Cần 5000 ZCoin.",
                ephemeral: true
            });
        }

        await db.sub(`money_${userId}`, 5000);

        const rewards = [
            "⚙️ Iron Rod",
            "✨ Golden Rod",
            "🚀 Booster",
            "💰 10000 ZCoin",
            "🐉 Dragon Rod"
        ];

        const reward = rewards[
            Math.floor(Math.random() * rewards.length)
        ];

        if (reward === "⚙️ Iron Rod") {
            await db.set(`rod_${userId}`, "iron");
        }

        if (reward === "✨ Golden Rod") {
            await db.set(`rod_${userId}`, "golden");
        }

        if (reward === "🐉 Dragon Rod") {
            await db.set(`rod_${userId}`, "dragon");
        }

        if (reward === "🚀 Booster") {

            const boost = await db.get(`boost_${userId}`) || 1;

            await db.set(`boost_${userId}`, boost + 1);
        }

        if (reward === "💰 10000 ZCoin") {
            await db.add(`money_${userId}`, 10000);
        }

        const embed = new EmbedBuilder()
        .setTitle("🎁 Gacha")
        .setDescription(`Bạn nhận được:\n${reward}`)
        .setColor("Purple");

        return interaction.reply({ embeds: [embed] });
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