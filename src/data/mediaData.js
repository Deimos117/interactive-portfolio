/**
 * 시네마 미디어 아트 작품 메타데이터
 * - 추후 작품이 늘어나면 이 배열에 항목을 추가하고 CinemaScene 목록과 연동할 수 있습니다.
 */

export const MEDIA_WORKS = [
    {
        id: 'lai',
        title: 'LAI — Monochrome Study',
        subtitle: 'Interactive Audio-Visual Media Art',
        year: '2026',
        medium: 'Real-time Generative Video / Sound',
        videoKey: 'cinema-video',
        videoPath: 'assets/video/LAI.mp4',
        thumbnailKey: 'portfolio-image',
        description:
            '흑과 백의 대비, 빛과 그림자의 리듬을 탐구한 미디어 아트 작업입니다.\n\n' +
            '화면의 점·선·면이 사운드의 호흡에 맞춰 유기적으로 변형되며,\n' +
            '관객이 디지털 공간 속에서 공간감을 체감하도록 설계했습니다.\n\n' +
            '[조작 안내] Space: 일시정지/재생  |  R: 처음부터  |  X: 상영 종료',
    },
];
