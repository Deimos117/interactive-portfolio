export class Player extends Phaser.GameObjects.Container {
    constructor(scene, x, y, texture = 'player-idle') {
        super(scene, x, y);

        // 0. 발밑 그림자 (바닥 대비 및 점프 높이 표현용)
        this.shadow = scene.add.graphics();
        this.shadow.fillStyle(0x111111, 0.35);
        this.shadow.fillEllipse(0, 0, 22, 10);
        this.add(this.shadow);

        // 1. 스프라이트 객체를 컨테이너 내부에 생성 (점프 시 이 스프라이트만 위아래로 움직임)
        this.sprite = scene.add.sprite(0, 0, texture);
        this.sprite.setOrigin(0.5, 1); // 발끝 기준 정렬
        if (scene.anims.exists('player-idle')) {
            this.sprite.play('player-idle');
        }
        this.add(this.sprite);

        // 2. 씬에 컨테이너 추가 및 물리 엔진 활성화
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // 3. 물리 충돌 히트박스(Body) 설정
        // 히트박스는 캐릭터의 발밑에 위치하도록 설정 (벽이나 건물과의 충돌용)
        this.body.setSize(28, 14);
        this.body.setOffset(-14, -14);

        // 4. 플레이어 설정
        this.speed = 200;
        this.isJumping = false;
        this.jumpVelocity = 0;

        // 5. WASD 및 Space(점프) 키 입력 설정
        this.cursors = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        });
    }

    update() {
        // === 1. 이동(WASD) 로직 ===
        this.body.setVelocity(0);

        if (this.cursors.left.isDown) {
            this.body.setVelocityX(-this.speed);
        } else if (this.cursors.right.isDown) {
            this.body.setVelocityX(this.speed);
        }

        if (this.cursors.up.isDown) {
            this.body.setVelocityY(-this.speed);
        } else if (this.cursors.down.isDown) {
            this.body.setVelocityY(this.speed);
        }

        const isMoving = this.body.velocity.x !== 0 || this.body.velocity.y !== 0;

        // 대각선 이동 시 정규화
        if (isMoving) {
            this.body.velocity.normalize().scale(this.speed);
        }

        // === 2. 좌우 대칭 반전 및 Idle/Walk 애니메이션 ===
        // 원본 스프라이트가 왼쪽(←)을 보고 있으므로 왼쪽 이동 시 flipX=false, 오른쪽 이동 시 flipX=true
        if (this.body.velocity.x < 0) {
            this.sprite.setFlipX(false);
        } else if (this.body.velocity.x > 0) {
            this.sprite.setFlipX(true);
        }

        if (isMoving) {
            this.sprite.play('player-walk', true);
        } else {
            this.sprite.play('player-idle', true);
        }

        // === 3. 점프(Space) 로직 ===
        if (Phaser.Input.Keyboard.JustDown(this.cursors.space) && !this.isJumping) {
            this.isJumping = true;
            this.jumpVelocity = -12;
        }

        if (this.isJumping) {
            this.sprite.y += this.jumpVelocity;
            this.jumpVelocity += 0.8;

            // 점프 높이에 따라 바닥 그림자 크기 축소
            const heightRatio = Math.min(1, Math.abs(this.sprite.y) / 90);
            const shadowScale = 1 - heightRatio * 0.5;
            this.shadow.setScale(shadowScale);

            if (this.sprite.y >= 0) {
                this.sprite.y = 0;
                this.isJumping = false;
                this.jumpVelocity = 0;
                this.shadow.setScale(1);
            }
        }

        // === 4. 깊이 정렬 (타일=0, 아이템=10, 건물=20, 플레이어=100+ 로 항상 가장 앞에 표시) ===
        this.setDepth(100 + (this.y + 800) * 0.001);
    }
}
