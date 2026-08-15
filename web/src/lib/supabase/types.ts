export type RaffleStatus = "active" | "closed" | "settled";
export type TicketStatus = "available" | "reserved" | "sold";

export type RaffleRow = {
  id: string;
  onchain_id: number | null;
  title: string;
  ticket_price: number;
  total_tickets: number;
  status: RaffleStatus;
  winning_number: number | null;
  winner_address: string | null;
  settle_transaction_hash: string | null;
  external_lottery_name: string;
  external_lottery_url: string | null;
  draw_date: string;
  contract_address: string | null;
  chain_id: number | null;
  created_at: string;
};

export type TicketRow = {
  id: string;
  raffle_id: string;
  ticket_number: number;
  owner_address: string | null;
  transaction_hash: string | null;
  status: TicketStatus;
  reserved_until: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      raffles: {
        Row: RaffleRow;
        Insert: Partial<RaffleRow> & Pick<RaffleRow, "title" | "ticket_price" | "total_tickets" | "external_lottery_name" | "draw_date">;
        Update: Partial<RaffleRow>;
        Relationships: [];
      };
      tickets: {
        Row: TicketRow;
        Insert: Partial<TicketRow> & Pick<TicketRow, "raffle_id" | "ticket_number">;
        Update: Partial<TicketRow>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
    Enums: {
      raffle_status: RaffleStatus;
      ticket_status: TicketStatus;
    };
  };
};
