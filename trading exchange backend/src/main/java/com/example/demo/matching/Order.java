package com.example.demo.matching;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public class Order {

    public enum Side { BUY, SELL }
    public enum Type { LIMIT, MARKET }
    public enum Status { NEW, PARTIALLY_FILLED, FILLED, CANCELLED }

    private final String id;
    private final UUID ownerId;
    private final Side side;
    private final Type type;
    private final BigDecimal price;       // Limit price or optional market protection price
    private final long quantity;
    private long filledQuantity;
    private Status status;
    private final Instant timestamp;

    public Order(String id, Side side, Type type, BigDecimal price, long quantity, Instant timestamp) {
        this(id, side, type, price, quantity, timestamp, null);
    }

    public Order(String id, Side side, Type type, BigDecimal price, long quantity, Instant timestamp, UUID ownerId) {
        this.id = id;
        this.ownerId = ownerId;
        this.side = side;
        this.type = type;
        this.price = price;
        this.quantity = quantity;
        this.filledQuantity = 0;
        this.status = Status.NEW;
        this.timestamp = timestamp;
    }

    long remainingQuantity(){
        return quantity - filledQuantity;
    }

    public boolean isFilled() { return remainingQuantity() == 0; }


    void fill(long quantity){
        filledQuantity += quantity;
        status = isFilled() ? Status.FILLED : Status.PARTIALLY_FILLED;

    }

    void cancel() { status = Status.CANCELLED; }


    public String getId() { return id; }
    public UUID getOwnerId() { return ownerId; }
    public Side getSide() { return side; }
    public Type getType() { return type; }
    public BigDecimal getPrice() { return price; }
    public long getQuantity() { return quantity; }
    public long getFilledQuantity() { return filledQuantity; }
    public Status getStatus() { return status; }
    public Instant getTimestamp() { return timestamp; }

}
