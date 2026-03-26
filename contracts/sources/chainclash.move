module chainclash::game {
    use one::object::UID;
    use one::tx_context::sender;
    use std::option;

    /// Player actions
    public enum Action {
        Attack,
        Defend,
        PowerUp,
    }

    /// Player state
    public struct Player has copy, drop, store {
        addr: address,
        hp: u8,
        power: u8,
        defending: bool,
    }

    /// Game state
    public struct Game has key, store {
        id: UID,
        player1: Player,
        player2: Player,
        turn: u8, // 1 or 2
        finished: bool,
        winner: option::Option<address>,
    }

    /// Event emitted after each move
    public struct MoveEvent has copy, drop, store {
        game_id: address,
        player: address,
        action: u8,
        hp1: u8,
        hp2: u8,
        turn: u8,
    }

    /// Create a new game
    public entry fun create_game(opponent: address, ctx: &mut TxContext) {
        let id = one::object::new(ctx);
        let player1 = Player { addr: sender(ctx), hp: 10, power: 1, defending: false };
        let player2 = Player { addr: opponent, hp: 10, power: 1, defending: false };
        let game = Game { id, player1, player2, turn: 1, finished: false, winner: option::none() };
        one::transfer::share_object(game);
    }

    /// Submit a move
    public fun play_move(game: &mut Game, action: u8, ctx: &mut TxContext) {
        let sender_addr = sender(ctx);
        assert!(!game.finished, 1);
        // Select active and opponent player by turn
        if (game.turn == 1) {
            assert!(game.player1.addr == sender_addr, 2);
            // Reset defending
            game.player1.defending = false;
            // Action logic
            if (action == 0) { // Attack
                let dmg = game.player1.power;
                if (game.player2.defending) {
                    if (game.player2.hp > dmg / 2) {
                        game.player2.hp = game.player2.hp - (dmg / 2);
                    } else {
                        game.player2.hp = 0;
                    }
                } else {
                    if (game.player2.hp > dmg) {
                        game.player2.hp = game.player2.hp - dmg;
                    } else {
                        game.player2.hp = 0;
                    }
                }
            } else if (action == 1) { // Defend
                game.player1.defending = true;
            } else if (action == 2) { // PowerUp
                game.player1.power = game.player1.power + 1;
            }
            // Check win
            ;
            if (game.player2.hp == 0) {
                game.finished = true;
                game.winner = option::some(game.player1.addr);
            }
        } else {
            assert!(game.player2.addr == sender_addr, 2);
            // Reset defending
            game.player2.defending = false;
            // Action logic
            if (action == 0) { // Attack
                let dmg = game.player2.power;
                if (game.player1.defending) {
                    if (game.player1.hp > dmg / 2) {
                        game.player1.hp = game.player1.hp - (dmg / 2);
                    } else {
                        game.player1.hp = 0;
                    }
                } else {
                    if (game.player1.hp > dmg) {
                        game.player1.hp = game.player1.hp - dmg;
                    } else {
                        game.player1.hp = 0;
                    }
                }
            } else if (action == 1) { // Defend
                game.player2.defending = true;
            } else if (action == 2) { // PowerUp
                game.player2.power = game.player2.power + 1;
            }
            // Check win
            ;
            if (game.player1.hp == 0) {
                game.finished = true;
                game.winner = option::some(game.player2.addr);
            }
        }
        // Switch turn
        ;
        if (game.turn == 1) {
            game.turn = 2;
        } else {
            game.turn = 1;
        }
        ;
        one::event::emit(MoveEvent {
            game_id: one::object::uid_to_address(&game.id),
            player: sender_addr,
            action: action,
            hp1: game.player1.hp,
            hp2: game.player2.hp,
            turn: game.turn,
        });
    }
}
