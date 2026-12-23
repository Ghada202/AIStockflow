package com.stockflow.commercial.service;

import com.stockflow.commercial.entity.*;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;
import static org.mockito.Mockito.*;

final class ServiceFixtures {
    private ServiceFixtures() {}
    static User actor() { User u=mock(User.class); when(u.getId()).thenReturn(7L); return u; }
    static Warehouse warehouse() { Warehouse w=mock(Warehouse.class); when(w.getId()).thenReturn(3L); return w; }
    static Product product(long id) { Product p=mock(Product.class); when(p.getId()).thenReturn(id); return p; }
    static PurchaseOrder purchase() {
        PurchaseOrder p=new PurchaseOrder(); p.setId(11L); p.setWarehouse(warehouse());
        p.setStatus(com.stockflow.commercial.enums.PurchaseStatus.CONFIRMED); return p;
    }
    static PurchaseOrderItem purchaseItem(PurchaseOrder p, long id, int quantity) {
        PurchaseOrderItem i=new PurchaseOrderItem();i.setId(id);i.setPurchaseOrder(p);
        i.setQuantity(quantity);i.setProduct(product(id));return i;
    }
}
