const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
require('dotenv').config();

// إعدادات البوت
const config = {
    token: process.env.DISCORD_TOKEN,
    targetBotId: '282859044593598464',
    spinCommand: '+spin',
    botMessage: 'c @o.j3 51000',
    timeoutSeconds: 60
};

// الجوائز مع احتمالاتها
const prizes = [
    { name: '10k', probability: 30, emoji: '💰', color: 0xe74c3c },
    { name: '40k', probability: 20, emoji: '💎', color: 0x2ecc71 },
    { name: '80k', probability: 7, emoji: '👑', color: 0x9b59b6 },
    { name: '100k', probability: 3, emoji: '🏆', color: 0xf39c12 },
    { name: 'قيم اوفر', probability: 20, emoji: '🎁', color: 0x3498db },
    { name: '1m', probability: 0, emoji: '🏦', color: 0xf39c12 },
    { name: 'اعلان', probability: 10, emoji: '🎉', color: 0x2ecc71 },
    { name: 'Nitro Gaming', probability: 0, emoji: '🚀', color: 0x34495e }
];

// متغيرات لتتبع العمليات النشطة
const activeSessions = new Map();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.once('ready', () => {
    console.log(`البوت جاهز! ${client.user.tag}`);
    console.log(`بوت عجلة الحظ يشتغل الحين`);
    client.user.setActivity('عجلة الحظ | +spin', { type: 'PLAYING' });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot && message.author.id !== config.targetBotId) return;

    if (message.content.toLowerCase() === config.spinCommand && !message.author.bot) {
        await handleSpinCommand(message);
    }
    
    if (message.author.id === config.targetBotId) {
        await handleTargetBotResponse(message);
    }
});

async function handleSpinCommand(message) {
    const userId = message.author.id;
    const channelId = message.channel.id;
    
    if (activeSessions.has(userId)) {
        const errorEmbed = new EmbedBuilder()
            .setColor(0xff6b6b)
            .setTitle('خطأ')
            .setDescription('عندك لعبة شغالة الحين، خلاص خلها تخلص')
            .setTimestamp();
        
        return await message.reply({ embeds: [errorEmbed] });
    }

    try {
        await message.channel.send(config.botMessage);
        
        const waitingEmbed = new EmbedBuilder()
            .setColor(0xffa500)
            .setTitle('عجلة الحظ')
            .setDescription(`راسلت البوت، باجي أشوف إيش يقول\nننتظر رده...`)
            .addFields(
                { name: 'اللاعب', value: `<@${userId}>`, inline: true },
                { name: 'الوقت المتبقي', value: `${config.timeoutSeconds} ثانية`, inline: true }
            )
            .setFooter({ text: 'إذا ما رد البوت خلال 60 ثانية بألغي العملية' })
            .setTimestamp();

        const waitingMessage = await message.reply({ embeds: [waitingEmbed] });

        const session = {
            userId,
            channelId,
            startTime: Date.now(),
            waitingMessage,
            timeout: null
        };

        session.timeout = setTimeout(async () => {
            await cancelSession(userId, 'البوت ما رد');
        }, config.timeoutSeconds * 1000);

        activeSessions.set(userId, session);

        const countdown = setInterval(async () => {
            const currentSession = activeSessions.get(userId);
            if (!currentSession) {
                clearInterval(countdown);
                return;
            }

            const elapsed = Date.now() - currentSession.startTime;
            const remaining = Math.max(0, config.timeoutSeconds - Math.floor(elapsed / 1000));

            if (remaining > 0) {
                const updatedEmbed = new EmbedBuilder()
                    .setColor(0xffa500)
                    .setTitle('عجلة الحظ')
                    .setDescription(`راسلت البوت، باجي أشوف إيش يقول\nننتظر رده...`)
                    .addFields(
                        { name: 'اللاعب', value: `<@${userId}>`, inline: true },
                        { name: 'الوقت المتبقي', value: `${remaining} ثانية`, inline: true }
                    )
                    .setFooter({ text: 'إذا ما رد البوت خلال 60 ثانية بألغي العملية' })
                    .setTimestamp();

                try {
                    await waitingMessage.edit({ embeds: [updatedEmbed] });
                } catch (error) {
                    console.log('مشكلة في تحديث الرسالة:', error);
                    clearInterval(countdown);
                }
            } else {
                clearInterval(countdown);
            }
        }, 1000);

    } catch (error) {
        console.error('مشكلة في أمر الدوران:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(0xff6b6b)
            .setTitle('خطأ')
            .setDescription('صار خطأ، جرب مرة ثانية')
            .setTimestamp();
        
        await message.reply({ embeds: [errorEmbed] });
    }
}

async function handleTargetBotResponse(message) {
    if (message.content.includes('💰') || message.content.includes(':moneybag:')) {
        let targetUserId = null;
        let targetSession = null;

        for (const [userId, session] of activeSessions.entries()) {
            if (session.channelId === message.channel.id) {
                targetSession = session;
                targetUserId = userId;
                break;
            }
        }

        if (!targetUserId) {
            const lastMessages = await message.channel.messages.fetch({ limit: 20 });
            const spinMessage = lastMessages.find(msg => 
                !msg.author.bot && msg.content.toLowerCase() === '+spin'
            );
            
            if (spinMessage) {
                targetUserId = spinMessage.author.id;
            } else {
                const chargedEmbed = new EmbedBuilder()
                    .setColor(0x00ff00)
                    .setTitle('تم الشحن')
                    .setDescription('واحد شحن رصيده هنا\nبافتح له العجلة...')
                    .setTimestamp();

                await message.reply({ embeds: [chargedEmbed] });
                return;
            }
        }

        const chargedEmbed = new EmbedBuilder()
            .setColor(0x00ff00)
            .setTitle('تم الشحن')
            .setDescription('مبروك، تم شحن رصيدك\nخل أجهز لك العجلة...')
            .addFields(
                { name: 'اللاعب', value: `<@${targetUserId}>`, inline: true },
                { name: 'الحالة', value: 'أجهز العجلة...', inline: true }
            )
            .setFooter({ text: 'استنى شوية، العجلة جاية' })
            .setTimestamp();

        const chargedMessage = await message.reply({ embeds: [chargedEmbed] });

        setTimeout(async () => {
            const loadingEmbed = new EmbedBuilder()
                .setColor(0xffa500)
                .setTitle('أفتح العجلة')
                .setDescription('العجلة جاهزة\nبدأت تدور الحين...')
                .addFields(
                    { name: 'اللاعب', value: `<@${targetUserId}>`, inline: true },
                    { name: 'الحالة', value: 'الدوران بدأ', inline: true }
                )
                .setFooter({ text: 'إن شاء الله حظك حلو' })
                .setTimestamp();

            await chargedMessage.edit({ embeds: [loadingEmbed] });
            await spinWheelForCharge(targetUserId, chargedMessage);
        }, 2500);

        return;
    }

    let targetSession = null;
    let targetUserId = null;

    for (const [userId, session] of activeSessions.entries()) {
        if (session.channelId === message.channel.id) {
            targetSession = session;
            targetUserId = userId;
            break;
        }
    }

    if (!targetSession) return;

    const responseTime = Date.now() - targetSession.startTime;
    
    if (targetSession.timeout) {
        clearTimeout(targetSession.timeout);
    }

    if (responseTime <= 1000) {
        await spinWheel(targetUserId, targetSession);
    } else {
        await spinWheel(targetUserId, targetSession);
    }
}

async function spinWheel(userId, session) {
    try {
        const selectedPrize = selectRandomPrize();
        
        const spinningEmbed = new EmbedBuilder()
            .setColor(0x00ff00)
            .setTitle('العجلة تدور')
            .setDescription('العجلة بدأت تدور، استنى النتيجة')
            .addFields(
                { name: 'اللاعب', value: `<@${userId}>`, inline: true },
                { name: 'الحالة', value: 'تدور...', inline: true }
            )
            .setTimestamp();

        await session.waitingMessage.edit({ embeds: [spinningEmbed] });

        setTimeout(async () => {
            await showResult(userId, session, selectedPrize);
        }, 4000);

    } catch (error) {
        console.error('مشكلة في دوران العجلة:', error);
        await cancelSession(userId, 'خطأ في النظام');
    }
}

function selectRandomPrize() {
    const random = Math.random() * 100;
    let cumulative = 0;

    for (const prize of prizes) {
        cumulative += prize.probability;
        if (random <= cumulative && prize.probability > 0) {
            return prize;
        }
    }

    return prizes[0];
}

async function spinWheelForCharge(userId, waitingMessage) {
    try {
        const selectedPrize = selectRandomPrize();
        
        const spinningEmbed = new EmbedBuilder()
            .setColor(0x9b59b6)
            .setTitle('العجلة تدور')
            .setDescription('العجلة بدأت تدور بقوة\nالنتيجة جاية...')
            .addFields(
                { name: 'اللاعب', value: `<@${userId}>`, inline: true },
                { name: 'الحالة', value: 'تدور بقوة...', inline: true }
            )
            .setFooter({ text: 'العجلة تخف شوي شوي...' })
            .setTimestamp();

        await waitingMessage.edit({ embeds: [spinningEmbed] });

        setTimeout(async () => {
            await showResultForCharge(userId, waitingMessage, selectedPrize);
        }, 4000);

    } catch (error) {
        console.error('مشكلة في دوران عجلة الشحن:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(0xff6b6b)
            .setTitle('خطأ')
            .setDescription('صار خطأ في دوران العجلة')
            .setTimestamp();
        
        await waitingMessage.edit({ embeds: [errorEmbed] });
    }
}

async function showResult(userId, session, prize) {
    try {
        const resultEmbed = new EmbedBuilder()
            .setColor(prize.color)
            .setTitle('مبروك')
            .setDescription(`${prize.emoji} ربحت: ${prize.name}`)
            .addFields(
                { name: 'الفائز', value: `<@${userId}>`, inline: true },
                { name: 'الجائزة', value: `${prize.emoji} ${prize.name}`, inline: true },
                { name: 'نوع الجائزة', value: getPrizeType(prize.name), inline: true }
            )
            .setFooter({ text: 'مبروك، استمتع بجائزتك' })
            .setTimestamp();

        const playAgainButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('play_again')
                    .setLabel('العب مرة ثانية')
                    .setStyle(ButtonStyle.Primary)
            );

        await session.waitingMessage.edit({ 
            embeds: [resultEmbed],
            components: [playAgainButton]
        });

        activeSessions.delete(userId);

    } catch (error) {
        console.error('مشكلة في إظهار النتيجة:', error);
        await cancelSession(userId, 'خطأ في عرض النتيجة');
    }
}

async function showResultForCharge(userId, waitingMessage, prize) {
    try {
        const resultEmbed = new EmbedBuilder()
            .setColor(prize.color)
            .setTitle('مبروك الشحن والربح')
            .setDescription(`تم الشحن: ✅\n${prize.emoji} الجائزة: ${prize.name}`)
            .addFields(
                { name: 'الفائز', value: `<@${userId}>`, inline: true },
                { name: 'الجائزة', value: `${prize.emoji} ${prize.name}`, inline: true },
                { name: 'نوع العجلة', value: 'عجلة الشحن', inline: true },
                { name: 'نوع الجائزة', value: getPrizeType(prize.name), inline: true },
                { name: 'الحالة', value: 'مكتملة', inline: true }
            )
            .setFooter({ text: 'حصلت على الجائزة من عجلة الشحن المجانية' })
            .setTimestamp();

        const playAgainButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('play_again_charge')
                    .setLabel('عجلة الحظ العادية')
                    .setStyle(ButtonStyle.Secondary)
            );

        await waitingMessage.edit({ 
            embeds: [resultEmbed],
            components: [playAgainButton]
        });

        console.log(`عجلة الشحن: ${userId} ربح ${prize.name}`);

    } catch (error) {
        console.error('مشكلة في إظهار نتيجة الشحن:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(0xff6b6b)
            .setTitle('خطأ في النتيجة')
            .setDescription('صار خطأ في عرض النتيجة')
            .setTimestamp();
        
        await waitingMessage.edit({ embeds: [errorEmbed] });
    }
}

function getPrizeType(prizeName) {
    switch (prizeName) {
        case '10k':
        case '40k':
        case '80k':
        case '100k':
        case '1m':
            return 'نقاط';
        case 'قيم اوفر':
            return 'عنصر خاص';
        case 'Nitro Gaming':
            return 'اشتراك مميز';
        default:
            return 'جائزة';
    }
}

async function cancelSession(userId, reason) {
    const session = activeSessions.get(userId);
    if (!session) return;

    try {
        const cancelEmbed = new EmbedBuilder()
            .setColor(0xff6b6b)
            .setTitle('تم إلغاء العملية')
            .setDescription(`السبب: ${reason}`)
            .addFields(
                { name: 'اللاعب', value: `<@${userId}>`, inline: true },
                { name: 'نصيحة', value: 'جرب مرة ثانية بكتابة +spin', inline: true }
            )
            .setFooter({ text: 'تقدر تجرب مرة ثانية الحين' })
            .setTimestamp();

        await session.waitingMessage.edit({ embeds: [cancelEmbed], components: [] });

        if (session.timeout) {
            clearTimeout(session.timeout);
        }

        activeSessions.delete(userId);

    } catch (error) {
        console.error('مشكلة في إلغاء الجلسة:', error);
        activeSessions.delete(userId);
    }
}

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    if (interaction.customId === 'play_again') {
        const userId = interaction.user.id;
        
        if (activeSessions.has(userId)) {
            await interaction.reply({
                content: 'عندك لعبة شغالة!',
                ephemeral: true
            });
            return;
        }

        await interaction.reply({
            content: 'اكتب +spin عشان تلعب مرة ثانية',
            ephemeral: true
        });
    }

    if (interaction.customId === 'play_again_charge') {
        const userId = interaction.user.id;
        
        if (activeSessions.has(userId)) {
            await interaction.reply({
                content: 'عندك لعبة شغالة!',
                ephemeral: true
            });
            return;
        }

        await interaction.reply({
            content: 'اكتب +spin عشان تلعب عجلة الحظ العادية\nأو استنى عمليات شحن أكثر عشان تحصل عجلات مجانية',
            ephemeral: true
        });
    }
});

client.on('error', (error) => {
    console.error('خطأ في البوت:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('خطأ غير معالج:', error);
});

client.login(config.token).catch(error => {
    console.error('فشل في تسجيل الدخول:', error);
    console.log('تأكد من التوكن');
});
