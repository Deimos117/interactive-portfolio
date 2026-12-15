/**
 * 시네마 미디어 아트 작품 메타데이터
 * - 추후 작품이 늘어나면 이 배열에 항목을 추가하고 CinemaScene 목록과 연동할 수 있습니다.
 */

export const MEDIA_WORKS = [
    {
        id: 'logo animation',
        title: 'Logo-animation-introduce',
        subtitle: 'Behind the scene of Making Logo animation',
        year: '2026-09-06',
        medium: 'Logo animation made with clip studio',
        videoKey: 'cinema-video',
        videoPath: 'assets/video/LAI.mp4',
        thumbnailKey: 'portfolio-image',
        description:
            '아티스트 활동을 할때 사용될 로고 애니메이션의 제작기 입니다.\n\n' +
            '앞으로의 미디어 작품 및 콘텐츠의 인트로, 아웃트로를 담당할 애니메이션이랍니다.\n' +
            '해당 로고와 애니메이션의 디자인은 Clip studio로 제작되었습니다.\n\n' +
            '[조작 안내] Space: 일시정지/재생  |  R: 처음부터  |  M: 뮤트  |   X: 상영 종료',
    },
];
