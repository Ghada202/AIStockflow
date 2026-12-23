package com.stockflow.commercial.service;
import com.stockflow.commercial.dto.CustomerRequest;
import com.stockflow.commercial.entity.Customer;
import com.stockflow.commercial.mapper.CustomerMapper;
import com.stockflow.commercial.mapper.PaginationMapper;
import com.stockflow.commercial.repository.CustomerRepository;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class CustomerServiceTest {
    private final CustomerRepository repository=mock(CustomerRepository.class);
    private final CommercialData data=mock(CommercialData.class);
    private final CommercialAccess access=mock(CommercialAccess.class);
    private final CustomerService service=new CustomerService(repository,new CustomerMapper(),data,access,mock(PaginationMapper.class));
    @Test void normalizesCodeBeforeInsert() {
        when(repository.saveAndFlush(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));
        assertEquals("CUS-01",service.create(new CustomerRequest(" cus-01 ","Customer",null,null,null,null)).code());
        verify(access).management();
    }
    @Test void rejectsDuplicateCode() {
        when(data.customerCodeExists("CUS-01",null)).thenReturn(true);
        assertThrows(BusinessException.class,()->service.create(new CustomerRequest("cus-01","Customer",null,null,null,null)));
        verifyNoInteractions(repository);
    }
}
