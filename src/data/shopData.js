/**
 * 상점 판매 아이템 및 상점 주인 대화 데이터
 * - GDD 미결 사항 확정 시 이 파일의 목록과 가격을 수정하면 상점에 즉시 반영됩니다.
 */

export const SHOP_ITEMS = [
    {
        id: 'album_monochrome',
        name: 'MONOCHROME TAPE',
        category: 'ALBUM',
        buyPrice: 3,
        sellPrice: 2,
        description: '아티스트의 초기 흑백 사운드스케이프 데모 음반.\n(추후 집 턴테이블에서 재생 가능)',
    },
    {
        id: 'album_static_echo',
        name: 'STATIC ECHO LP',
        category: 'ALBUM',
        buyPrice: 5,
        sellPrice: 3,
        description: '아날로그 노이즈와 피아노 선율이 섞인 한정판 LP.\n(추후 집 턴테이블에서 재생 가능)',
    },
    {
        id: 'sketchbook',
        name: 'CONCEPT SKETCH',
        category: 'BOOK',
        buyPrice: 4,
        sellPrice: 2,
        description: '이 세계의 초기 스케치와 아이디어가 담긴 소책자.',
    },
    {
        id: 'cinema_pass',
        name: 'SILENT PASS',
        category: 'TICKET',
        buyPrice: 2,
        sellPrice: 1,
        description: '시네마 VIP 상영을 기념하는 흑백 티켓.',
    },
];

export const SHOP_DIALOGUES = {
    greeting: '* 어서 오세요.\n* 바깥에서 모아온 조각들로 거래할 수 있습니다.',
    buyPrompt: '* 무엇을 구매하시겠습니까?',
    sellPrompt: '* 어떤 물건을 파시겠습니까?',
    sellEmpty: '* 팔 수 있는 물건이 아무것도 없네요.',
    notEnoughGold: '* 소지한 재화가 부족합니다.\n* 바깥 맵을 조금 더 탐험해보세요.',
    buySuccess: (itemName) => `* [${itemName}] 구매 완료!\n* 좋은 선택입니다.`,
    sellSuccess: (itemName, price) => `* [${itemName}] 판매 완료.\n* ${price} ITEM을 돌려받았습니다.`,
    farewell: '* 또 들러주세요. 탐험을 응원합니다.',
    talkTopics: [
        {
            label: '아티스트에 대해',
            lines: [
                '* 이 공간을 만든 사람은 영상과 사운드,\n  인터렉티브 미디어를 다루는 크리에이터입니다.',
                '* 서쪽의 시네마에서는 영상을 볼 수 있고,\n  이곳에서 얻은 음반은 나중에 집에서 들을 수 있죠.',
            ],
        },
        {
            label: '이 마을에 대해',
            lines: [
                '* 모든 것이 흑과 백으로만 이루어진\n  작은 픽셀 세계입니다.',
                '* 지금은 시네마와 상점이 먼저 문을 열었지만,\n  곧 방명록 게시판과 아티스트의 집도 열릴 거예요.',
            ],
        },
        {
            label: '재화에 대해',
            lines: [
                '* 바깥 맵 곳곳에 흩어져 있는\n  하얀 다이아몬드 조각을 보셨나요?',
                '* 그 조각을 모아서 제게 가져오시면\n  특별한 음반이나 기념품으로 교환해 드립니다.',
            ],
        },
    ],
};
